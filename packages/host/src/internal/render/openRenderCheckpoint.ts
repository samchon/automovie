import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCaptureSubject,
  IAutoMovieDrawnPass,
  IAutoMovieRenderSpec,
} from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { hashBytes } from "../file/hashBytes";
import { readErrorCode } from "../file/readErrorCode";
import { touchFile } from "../file/touchFile";
import type { IOpenRenderCheckpointResult } from "./IOpenRenderCheckpointResult";
import { releaseRenderOutput } from "./releaseRenderOutput";
import { reserveRenderOutput } from "./reserveRenderOutput";

/**
 * One render owns the checkpoint directory until its session closes.
 *
 * A stored file that cannot be used, such as a damaged one, is drawn again. It
 * stays beside the new one as `<name>.damaged`, and the receipt names it.
 */
export async function openRenderCheckpoint(
  props: AutoMovieHostRender.IRenderVideoInput,
  input: AutoMovieHostRender.ICheckpoint,
  profile: Omit<IAutoMovieRenderSpec, "frameFormat">,
  open: () => Promise<AutoMovieHostRender.IRenderVideoSession>,
): Promise<IOpenRenderCheckpointResult> {
  if (
    !/^[a-f0-9]{64}$/u.test(input.identity) ||
    input.rendererIdentity.trim() === ""
  )
    throw new Error(
      "Render checkpoint needs the source SHA-256 and renderer identity",
    );
  if (input.directory.trim() === "")
    throw new Error("Render checkpoint directory is blank");
  const directory: string = path.resolve(props.root, input.directory);
  const signature: string = hashBytes(
    Buffer.from(
      JSON.stringify([
        input.identity,
        input.rendererIdentity,
        props.subject,
        props.props,
        props.background ?? "scene",
        props.passes ?? [],
        props.tracks ?? [],
        props.pose ?? "bone-segments",
        props.flow === true,
        profile,
      ]),
    ),
  );
  await fs.mkdir(directory, { recursive: true });
  const staging: string = await fs.mkdtemp(path.join(directory, ".render-"));
  const lock: string = path.join(directory, ".render-checkpoint");
  let ticket: string | undefined;
  let compiler: AutoMovieCompiler | undefined;
  // The draw session's open, once begun.
  let opening: Promise<AutoMovieHostRender.IRenderVideoSession> | undefined;
  async function close(): Promise<void> {
    try {
      // A session that failed to open has nothing to close; its failure
      // reached the call that opened it.
      const session: AutoMovieHostRender.IRenderVideoSession | undefined =
        await opening?.catch((): undefined => undefined);
      await session?.close();
    } finally {
      compiler?.close();
      try {
        if (ticket !== undefined) await releaseRenderOutput(lock, ticket);
      } finally {
        await fs.rm(staging, { recursive: true });
      }
    }
  }
  const receipt: IOpenRenderCheckpointResult["receipt"] = {
    directory,
    identity: input.identity,
    reusedFrames: [],
    retainedFrames: [],
    redrawn: [],
  };
  /** What `decode` reads from a stored file, or null with the file set aside. */
  async function readKept<T>(
    target: string,
    decode: (bytes: Buffer) => T,
  ): Promise<T | null> {
    const bytes: Buffer = await fs.readFile(target);
    try {
      return decode(bytes);
    } catch (error) {
      const file: string = target.replace(/\.bin$/u, ".damaged");
      await fs.rename(target, file);
      receipt.redrawn.push({
        file,
        reason: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }
  try {
    ticket = await reserveRenderOutput(staging, lock, directory);
    const manifestFile: string = path.join(directory, "manifest.bin");
    const stored: IManifest | null = await readKept(
      manifestFile,
      (bytes: Buffer): IManifest => {
        const { metadata }: IUnpackResult<IManifest> = unpack<IManifest>(
          bytes,
          manifestFile,
        );
        const { width, height }: IAutoMovieCaptureSubject = metadata.subject;
        // A stored manifest is file text: its raster must be whole pixels.
        if (
          ![width, height].every(
            (side: number): boolean => Number.isSafeInteger(side) && side > 0,
          )
        )
          throw new Error(`Render checkpoint raster is invalid in ${manifestFile}`);
        return metadata;
      },
    ).catch((error: unknown): null => {
      if (readErrorCode(error) === "ENOENT") return null;
      throw error;
    });
    if (
      stored !== null &&
      (stored.version !== 1 || stored.signature !== signature)
    )
      throw new Error(`Render checkpoint identity changed in ${directory}`);
    let manifest: IManifest;
    if (stored === null) {
      opening = open();
      const session: AutoMovieHostRender.IRenderVideoSession = await opening;
      manifest = {
        version: 1,
        signature,
        backend: session.backend,
        subject: session.subject,
        depth: session.depth !== undefined,
      };
      await atomicFile(staging, manifestFile, pack(manifest));
    } else {
      manifest = stored;
      // The time of the last use, by which old checkpoints are dropped.
      await touchFile(manifestFile);
    }
    const { subject, backend }: IManifest = manifest;
    compiler = new AutoMovieCompiler();
    const clock = compiler.film.clock;
    const rate = subject.schedule?.rate ?? clock.rate(subject.fps).value;
    if (!rate) throw new Error("Invalid checkpoint frame rate");
    const frameIdentity: string = hashBytes(
      Buffer.from(JSON.stringify(manifest)),
    );
    // The frames earlier attempts retained, listed once: a frame the
    // checkpoint lacks then reaches the draw session with no disk probe ahead
    // of it, so frames asked for together reach it in the order asked.
    const names: string[] = await fs.readdir(directory);
    function listKept(kind: "frame" | "flow"): ReadonlySet<number> {
      return new Set(
        names.flatMap((name: string): number[] => {
          const match: RegExpExecArray | null = new RegExp(
            `^${kind}-(0|[1-9]\\d*)\\.bin$`,
            "u",
          ).exec(name);
          return match === null ? [] : [Number(match[1])];
        }),
      );
    }
    const kept: ReadonlySet<number> = listKept("frame");
    const keptFlows: ReadonlySet<number> = listKept("flow");
    /** The native frame at `seconds`, refusing a second off the clock. */
    function indexOf(seconds: number): number {
      const index: number | null = seconds === 0
        ? 0
        : clock.frameCount(seconds, rate!, "exact").value;
      if (
        index === null ||
        (subject.schedule &&
        subject.schedule.frames[index]?.productionSecond !== seconds)
      )
        throw new Error(
          `Render checkpoint time ${seconds} is outside the native clock`,
        );
      return index;
    }

    // A new checkpoint took its manifest from the session it opened; a kept
    // one opens the session on the first frame it lacks.
    let checked: Promise<AutoMovieHostRender.IRenderVideoSession> | undefined =
      opening;
    /**
     * Open the draw session once and check it against the manifest. Frames the
     * checkpoint lacks, asked for together, share that one open and reach the
     * session in the order asked.
     */
    const live: () => Promise<AutoMovieHostRender.IRenderVideoSession> =
      (): Promise<AutoMovieHostRender.IRenderVideoSession> =>
        (checked ??=
          (async (): Promise<AutoMovieHostRender.IRenderVideoSession> => {
            opening = open();
            const session: AutoMovieHostRender.IRenderVideoSession =
              await opening;
            if (
              session.backend !== backend ||
              JSON.stringify(session.subject) !== JSON.stringify(subject) ||
              (manifest.depth !== undefined &&
                (session.depth !== undefined) !== manifest.depth)
            )
              throw new Error(
                `Render checkpoint subject or backend changed in ${directory}`,
              );
            return session;
          })());
    return {
      receipt,
      session: {
        subject,
        backend,
        close,
        async frame(
          seconds,
          passes,
          inspectionDiagnostics,
          background,
          diagnosticPass,
          options,
        ) {
          // A pick answers one request and is no frame of the film.
          if (options?.pick !== undefined)
            return (await live()).frame(
              seconds,
              passes,
              inspectionDiagnostics,
              background,
              diagnosticPass,
              options,
            );
          const index: number = indexOf(seconds);
          const target: string = path.join(directory, `frame-${index}.bin`);
          if (kept.has(index)) {
            const pictures: IAutoMovieDrawnPass[] | null = await readKept(
              target,
              (bytes: Buffer): IAutoMovieDrawnPass[] =>
                decodeFrame(bytes, target, subject, index, passes, frameIdentity),
            );
            if (pictures !== null) {
              record(receipt.reusedFrames, index);
              record(receipt.retainedFrames, index);
              return pictures;
            }
          }
          const session: AutoMovieHostRender.IRenderVideoSession = await live();
          const pictures: IAutoMovieDrawnPass[] = await session.frame(
            seconds,
            passes,
            inspectionDiagnostics,
            background,
            diagnosticPass,
            options,
          );
          const pixelCount: number = subject.width * subject.height;
          if (
            pictures.length !== passes.length ||
            pictures.some(
              (entry, slot) =>
                entry.pass !== passes[slot] ||
                entry.picture.width !== subject.width ||
                entry.picture.height !== subject.height ||
                (entry.picture.pixels.length !== pixelCount * 4 &&
                  entry.picture.pixels.length !== pixelCount * 8),
            )
          )
            throw new Error(
              `Render checkpoint frame ${index} has unexpected passes or raster`,
            );
          const metadata: IFrame = {
            index,
            identity: frameIdentity,
            passes: pictures.map(({ picture, ...entry }) => ({
              ...entry,
              byteLength: picture.pixels.byteLength,
            })),
          };
          await atomicFile(
            staging,
            target,
            pack(
              metadata,
              pictures.map(
                ({ picture }) =>
                  new Uint8Array(
                    picture.pixels.buffer,
                    picture.pixels.byteOffset,
                    picture.pixels.byteLength,
                  ),
              ),
            ),
          );
          record(receipt.retainedFrames, index);
          return pictures;
        },
        // A kept film's ranges are measured again; they belong to no frame.
        // Define `depth` only when the wrapped session supports it, so a
        // session without depth keeps its single-picture relative fallback.
        ...(manifest.depth === false
          ? {}
          : {
              async depth(call, what) {
                const session: AutoMovieHostRender.IRenderVideoSession =
                  await live();
                if (session.depth === undefined)
                  throw new Error("The draw session measures no depth.");
                return session.depth(call, what);
              },
            }),
        async flow(call, what): Promise<Float32Array> {
          const index: number = indexOf(call.seconds);
          const target: string = path.join(directory, `flow-${index}.bin`);
          const metadata: IFlow = {
            index,
            identity: frameIdentity,
            next: call.next,
            width: call.width,
            height: call.height,
          };
          if (keptFlows.has(index)) {
            const kept: Float32Array | null = await readKept(
              target,
              (bytes: Buffer): Float32Array => {
                const stored: IUnpackResult<IFlow> = unpack<IFlow>(
                  bytes,
                  target,
                );
                if (
                  JSON.stringify(stored.metadata) !== JSON.stringify(metadata) ||
                  stored.pixels.length !== call.width * call.height * 8
                )
                  throw new Error(
                    `Render checkpoint flow identity mismatch in ${target}`,
                  );
                // Copied so the float view starts on a four-byte boundary.
                return new Float32Array(new Uint8Array(stored.pixels).buffer);
              },
            );
            if (kept !== null) return kept;
          }
          const flow: Float32Array = await (await live()).flow(call, what);
          await atomicFile(
            staging,
            target,
            pack(metadata, [
              new Uint8Array(flow.buffer, flow.byteOffset, flow.byteLength),
            ]),
          );
          return flow;
        },
      },
    };
  } catch (cause) {
    try {
      await close();
    } catch (closeFailure) {
      throw new AggregateError(
        [cause, closeFailure],
        `Could not close render checkpoint ${directory}`,
      );
    }
    throw cause;
  }
}

interface IManifest {
  version: 1;
  signature: string;
  backend: string;
  subject: IAutoMovieCaptureSubject;
  depth?: boolean;
}

interface IFrame {
  index: number;
  identity: string;
  passes: (Omit<IAutoMovieDrawnPass, "picture"> & {
    byteLength?: number;
  })[];
}

/** The identity of one retained forward flow, from frame `index`. */
interface IFlow {
  index: number;
  identity: string;
  next: number;
  width: number;
  height: number;
}

/**
 * Add a frame to a receipt list in clock order. Frames asked for together
 * settle in any order, but only a few frames apart, so the search from the end
 * stays short.
 *
 * @param frames The receipt list, in clock order.
 * @param index The frame that settled.
 */
function record(frames: number[], index: number): void {
  let at: number = frames.length;
  while (at > 0 && frames[at - 1]! > index) --at;
  frames.splice(at, 0, index);
}

/** The digest covers the metadata, its length and every channel's RGBA bytes. */
function pack(metadata: object, pixels: readonly Uint8Array[] = []): Buffer {
  const json: Buffer = Buffer.from(JSON.stringify(metadata));
  let pixelBytes: number = 0;
  for (const slice of pixels) pixelBytes += slice.byteLength;
  // Allocate one buffer for the 64-byte ASCII hex digest, 4-byte JSON length,
  // JSON metadata and raw pixel slices so large frames are copied once.
  const out: Buffer = Buffer.allocUnsafe(68 + json.length + pixelBytes);
  out.writeUInt32BE(json.length, 64);
  json.copy(out, 68);
  let offset: number = 68 + json.length;
  for (const slice of pixels) {
    out.set(slice, offset);
    offset += slice.byteLength;
  }
  out.write(hashBytes(out.subarray(64)), 0, 64, "ascii");
  return out;
}

function unpack<T>(file: Buffer, target: string): IUnpackResult<T> {
  const payload: Buffer = file.subarray(64);
  if (
    payload.length < 4 ||
    hashBytes(payload) !== file.subarray(0, 64).toString()
  )
    throw new Error(`Render checkpoint digest mismatch in ${target}`);
  const end: number = 4 + payload.readUInt32BE(0);
  if (end > payload.length)
    throw new Error(`Render checkpoint header is truncated in ${target}`);
  return {
    metadata: JSON.parse(payload.toString("utf8", 4, end)) as T,
    pixels: payload.subarray(end),
  };
}

function decodeFrame(
  file: Buffer,
  target: string,
  subject: IAutoMovieCaptureSubject,
  index: number,
  passes: readonly string[],
  identity: string,
): IAutoMovieDrawnPass[] {
  const { metadata, pixels }: IUnpackResult<IFrame> = unpack<IFrame>(
    file,
    target,
  );
  const pixelCount: number = subject.width * subject.height;
  const standardBytes: number = pixelCount * 4;
  const deepBytes: number = pixelCount * 8;
  if (
    metadata.identity !== identity ||
    metadata.index !== index ||
    metadata.passes.length !== passes.length ||
    metadata.passes.some((entry, slot) => entry.pass !== passes[slot])
  )
    throw new Error(`Render checkpoint frame identity mismatch in ${target}`);
  const lengths: number[] = metadata.passes.map(
    (entry): number => entry.byteLength ?? standardBytes,
  );
  let total: number = 0;
  for (const length of lengths) {
    if (length !== standardBytes && length !== deepBytes)
      throw new Error(`Render checkpoint frame identity mismatch in ${target}`);
    total += length;
  }
  if (pixels.length !== total)
    throw new Error(`Render checkpoint frame identity mismatch in ${target}`);
  let offset: number = 0;
  return metadata.passes.map(({ byteLength: _byteLength, ...entry }, slot) => {
    const size: number = lengths[slot]!;
    const slice: Uint8ClampedArray = new Uint8ClampedArray(
      pixels.buffer,
      pixels.byteOffset + offset,
      size,
    );
    offset += size;
    return {
      ...entry,
      picture: {
        width: subject.width,
        height: subject.height,
        pixels: slice,
      },
    };
  });
}

async function atomicFile(
  staging: string,
  target: string,
  bytes: Buffer,
): Promise<void> {
  const pending: string = path.join(staging, path.basename(target));
  await fs.writeFile(pending, bytes);
  await fs.rename(pending, target);
}

interface IUnpackResult<T> {
  metadata: T;
  pixels: Buffer;
}
