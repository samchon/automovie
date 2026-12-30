import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCaptureSubject,
  IAutoMovieDrawnPass,
  IAutoMovieRenderSpec,
} from "@automovie/interface";
import { createHash, type Hash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { hashBytes } from "../file/hashBytes";
import { hashText } from "../file/hashText";
import { readErrorCode } from "../file/readErrorCode";
import { touchFile } from "../file/touchFile";
import type { IOpenRenderCheckpointResult } from "./IOpenRenderCheckpointResult";
import type { IRenderInputs } from "./IRenderInputs";
import { releaseRenderOutput } from "./releaseRenderOutput";
import { renderSpanKeys } from "./renderSpanKeys";
import { reserveRenderOutput } from "./reserveRenderOutput";

/**
 * One render owns the checkpoint directory until its session closes.
 *
 * A stored file that cannot be used, such as a damaged one, is drawn again. It
 * stays beside the new one as `<name>.damaged`, and the receipt names it.
 */
export async function openRenderCheckpoint(
  props: Pick<AutoMovieHostRender.IRenderVideoInput,
    "root" | "subject" | "props" | "background" | "passes" | "tracks" | "pose" | "flow">,
  input: AutoMovieHostRender.ICheckpoint,
  profile: Omit<IAutoMovieRenderSpec, "frameFormat">,
  open: () => Promise<AutoMovieHostRender.IRenderVideoSession>,
  inputs?: IRenderInputs,
): Promise<IOpenRenderCheckpointResult> {
  const { identity, rendererIdentity, directory: folder } = input;
  if (
    !/^[a-f0-9]{64}$/u.test(identity) ||
    rendererIdentity.trim() === ""
  )
    throw new Error(
      "Render checkpoint needs the source SHA-256 and renderer identity",
    );
  if (folder.trim() === "")
    throw new Error("Render checkpoint directory is blank");
  const directory: string = path.resolve(props.root, folder);
  // A production file scan proves neither the mounted scene nor the state
  // its callbacks read. Even a matching manifest must not skip this mount.
  // A direct render supplies the exact input and renderer identities itself.
  if (inputs !== undefined && (inputs.environment === null || inputs.identity !== identity))
    return {
      session: await open(),
      receipt: { directory, identity, reusedFrames: [], retainedFrames: [], redrawn: [] },
      refusal: inputs.identity !== identity
        ? "The render inputs changed. Drawing live without a checkpoint."
        : "Production callbacks can read inputs outside the file scan. Drawing live without a checkpoint.",
    };
  const request = [
    rendererIdentity, props.subject, props.props, props.background ?? "scene",
    props.passes ?? [], props.tracks ?? [], props.pose ?? "bone-segments",
    props.flow === true, profile,
  ];
  const signature: string = hashText(JSON.stringify([identity, ...request]));
  await fs.mkdir(directory, { recursive: true });
  const staging: string = await fs.mkdtemp(path.join(directory, ".render-"));
  const lock: string = path.join(directory, ".render-checkpoint");
  let ticket: string | undefined;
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
      try {
        if (ticket !== undefined) await releaseRenderOutput(lock, ticket);
      } finally {
        await fs.rm(staging, { recursive: true });
      }
    }
  }
  const receipt: IOpenRenderCheckpointResult["receipt"] = {
    directory,
    identity,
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
    if (stored !== null && stored.signature !== signature)
      throw new Error(`Render checkpoint identity changed in ${directory}`);
    let manifest: IManifest;
    if (stored === null || stored.version !== 2) {
      opening = open();
      const session: AutoMovieHostRender.IRenderVideoSession = await opening;
      const keys = inputs !== undefined
        ? await renderSpanKeys(props.root, inputs, request, session.backend, session.subject)
        : undefined;
      manifest = {
        version: 2,
        signature,
        backend: session.backend,
        subject: session.subject,
        depth: session.depth !== undefined,
        ...(keys === undefined ? {} : { keys }),
      };
      await atomicFile(staging, manifestFile, pack(manifest));
    } else {
      manifest = stored;
      // The time of the last use, by which old checkpoints are dropped.
      await touchFile(manifestFile);
    }
    const { subject, backend }: IManifest = manifest;
    const previous = stored === null && manifest.keys !== undefined
      ? await previousFrames(directory, manifest)
      : undefined;
    const clock = AutoMovieCompiler.statelessFilm().clock;
    const rate = subject.schedule?.rate ?? clock.rate(subject.fps).value;
    if (!rate) throw new Error("Invalid checkpoint frame rate");
    const frameIdentity: string = hashBytes(
      Buffer.from(JSON.stringify(manifest)),
    );
    // The frames earlier attempts retained, listed once: a frame the
    // checkpoint lacks then reaches the draw session with no disk probe ahead
    // of it, so frames asked for together reach it in the order asked.
    const kept: Set<number> = new Set();
    const keptFlows: Set<number> = new Set();
    for (const name of await fs.readdir(directory)) {
      const match: RegExpExecArray | null = KEPT_FILE.exec(name);
      if (match !== null)
        (match[1] === "frame" ? kept : keptFlows).add(Number(match[2]));
    }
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
    // Sibling reads run together. Issue the misses in request order without
    // waiting for the drawings or writes of previous frames to finish.
    let issued: Promise<void> = Promise.resolve();
    return {
      receipt,
      session: {
        subject,
        backend,
        close,
        async frame(
          seconds,
          requestedPasses,
          inspectionDiagnostics,
          background,
          diagnosticPass,
          requestedOptions,
        ) {
          // Reads and callbacks can yield before the renderer receives this
          // request. Use the same snapshot to draw and identify the result.
          const passes = [...requestedPasses];
          const options = requestedOptions === undefined
            ? undefined
            : structuredClone(requestedOptions);
          const deep: boolean = options?.deep !== undefined;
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
          const call = hashText(
            JSON.stringify([seconds, inspectionDiagnostics, background, diagnosticPass, options]),
          );
          if (kept.has(index)) {
            const pictures: IAutoMovieDrawnPass[] | null = await readKept(
              target,
              (bytes: Buffer): IAutoMovieDrawnPass[] =>
                decodeFrame(bytes, target, subject, index, passes, frameIdentity, call, deep),
            );
            if (pictures !== null) {
              record(receipt.reusedFrames, index);
              record(receipt.retainedFrames, index);
              return pictures;
            }
          }
          let inherited: IAutoMovieDrawnPass[] | null = null;
          if (previous !== undefined) {
            const reading = previous.indices.has(index)
              ? readPrevious(previous, subject, index, passes, call, deep)
              : null;
            const turn = Promise.all([issued, reading]);
            issued = turn.then(() => undefined);
            inherited = (await turn)[1];
          }
          const drawn: IAutoMovieDrawnPass[] = inherited ?? await (await live()).frame(
            seconds,
            passes,
            inspectionDiagnostics,
            background,
            diagnosticPass,
            options,
          );
          const pixelCount: number = subject.width * subject.height;
          const invalid = () => new Error(`Render checkpoint frame ${index} has unexpected passes or raster`);
          if (drawn.length !== passes.length) throw invalid();
          // Validate, hash and deliver the very same view. The session lends
          // these bytes until the write completes, including a short write.
          const pictures: IAutoMovieDrawnPass[] = [];
          const slices: Uint8Array[] = [];
          const metadata: IFrame = {
            index, identity: frameIdentity, passes: [], call,
          };
          for (const [slot, { picture, ...entry }] of drawn.entries()) {
            const { width, height, pixels } = picture;
            if (
              entry.pass !== passes[slot] ||
              width !== subject.width || height !== subject.height ||
              pixels.length !== pixelCount * (deep && entry.pass === "beauty" ? 8 : 4)
            ) throw invalid();
            pictures.push({ ...entry, picture: { width, height, pixels } });
            metadata.passes.push({ ...entry, byteLength: pixels.byteLength });
            slices.push(new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength));
          }
          await atomicFile(staging, target, pack(metadata, slices));
          if (inherited !== null) record(receipt.reusedFrames, index);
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
          const { seconds, next, width, height } = call;
          const index: number = indexOf(seconds);
          const target: string = path.join(directory, `flow-${index}.bin`);
          const metadata: IFlow = {
            index,
            identity: frameIdentity,
            next, width, height,
          };
          if (keptFlows.has(index)) {
            const kept: Float32Array | null = await readKept(
              target,
              (bytes: Buffer): Float32Array => decodeFlow(bytes, target, metadata),
            );
            if (kept !== null) return kept;
          }
          let inherited: Float32Array | undefined;
          if (previous?.indices.has(index)) {
            const file = path.join(previous.directory, `flow-${index}.bin`);
            try {
              // An off-grid endpoint or an untracked neighbour needs live flow.
              if (previous.indices.has(indexOf(next)) && (await fs.lstat(file)).isFile())
                inherited = decodeFlow(await fs.readFile(file), file, {
                  ...metadata, identity: previous.identity,
                });
            } catch {
              // A missing or damaged sibling remains untouched.
            }
          }
          const flow = inherited ?? await (await live()).flow({ seconds, next, width, height }, what);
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

/** The name of a retained frame or flow, with its frame index. */
const KEPT_FILE: RegExp = /^(frame|flow)-(0|[1-9]\d*)\.bin$/u;

interface IManifest {
  version: 2;
  signature: string;
  backend: string;
  subject: IAutoMovieCaptureSubject;
  depth?: boolean;
  /** One key per dependency span, null for untracked frames. */
  keys?: readonly (string | null)[];
}

interface IFrame {
  index: number;
  identity: string;
  call: string;
  passes: (Omit<IAutoMovieDrawnPass, "picture"> & {
    byteLength: number;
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

interface IPreviousFrames {
  directory: string;
  identity: string;
  indices: ReadonlySet<number>;
}

function decodeFlow(bytes: Buffer, target: string, metadata: IFlow): Float32Array {
  const stored = unpack<IFlow>(bytes, target);
  if (
    JSON.stringify(stored.metadata) !== JSON.stringify(metadata) ||
    stored.pixels.length !== metadata.width * metadata.height * 8
  )
    throw new Error(`Render checkpoint flow identity mismatch in ${target}`);
  // Copy so the float view starts on a four-byte boundary.
  return new Float32Array(new Uint8Array(stored.pixels).buffer);
}

/**
 * Inspect one prior manifest, the most recently used unlocked checkpoint.
 * The key includes both ends, so a matching span covers the same indices
 * even if an earlier span split. Never enumerate the previous film's pixels.
 */
async function previousFrames(
  directory: string,
  manifest: IManifest,
): Promise<IPreviousFrames | undefined> {
  const parent = path.dirname(directory);
  let latest: string | undefined;
  let time = -Infinity;
  for (const entry of await fs.readdir(parent, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory() || !/^[0-9a-f]{16}$/u.test(entry.name)) continue;
    const folder = path.join(parent, entry.name);
    if (folder === directory) continue;
    const state = await fs.lstat(path.join(folder, "manifest.bin")).catch(() => null);
    if (!state?.isFile() || state.mtimeMs <= time) continue;
    const locked = await fs
      .lstat(path.join(folder, ".render-checkpoint"))
      .then(() => true)
      .catch((error: unknown) => readErrorCode(error) !== "ENOENT");
    if (locked) continue;
    latest = folder;
    time = state.mtimeMs;
  }
  if (latest === undefined) return;
  const file = path.join(latest, "manifest.bin");
  try {
    const { metadata } = unpack<IManifest>(await fs.readFile(file), file);
    if (metadata.version !== 2 || !Array.isArray(metadata.keys)) return;
    const keys = new Set(metadata.keys);
    const indices = new Set<number>();
    for (const [i, span] of (manifest.subject.schedule?.frameDependencies ?? []).entries()) {
      const key = manifest.keys?.[i];
      if (!key || !keys.has(key)) continue;
      for (let index = span.startFrame; index < span.endFrame; ++index)
        indices.add(index);
    }
    return { directory: latest, indices, identity: hashText(JSON.stringify(metadata)) };
  } catch {
    // A damaged or evicted sibling is a cache miss. Only its owner repairs it.
    return;
  }
}

/** Decode without renaming or writing anything in another checkpoint. */
async function readPrevious(
  previous: IPreviousFrames,
  subject: IAutoMovieCaptureSubject,
  index: number,
  passes: readonly string[],
  call: string,
  deep: boolean,
): Promise<IAutoMovieDrawnPass[] | null> {
  const file = path.join(previous.directory, `frame-${index}.bin`);
  try {
    if (!(await fs.lstat(file)).isFile()) return null;
    return decodeFrame(await fs.readFile(file), file, subject, index, passes, previous.identity, call, deep);
  } catch {
    return null;
  }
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

/**
 * The parts of a checkpoint file: a head with the 64 ASCII digits of the digest, the
 * length of the metadata and the metadata, and then the pixels where they lie. The digest
 * covers everything after itself.
 */
function pack(
  metadata: object,
  pixels: readonly Uint8Array[] = [],
): readonly Uint8Array[] {
  const json: Buffer = Buffer.from(JSON.stringify(metadata));
  const head: Buffer = Buffer.allocUnsafe(68 + json.length);
  head.writeUInt32BE(json.length, 64);
  json.copy(head, 68);
  const digest: Hash = createHash("sha256").update(head.subarray(64));
  for (const slice of pixels) digest.update(slice);
  head.write(digest.digest("hex"), 0, 64, "ascii");
  return [head, ...pixels];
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
  call: string,
  deep: boolean,
): IAutoMovieDrawnPass[] {
  const { metadata, pixels }: IUnpackResult<IFrame> = unpack<IFrame>(
    file,
    target,
  );
  const pixelCount: number = subject.width * subject.height;
  if (
    metadata.identity !== identity ||
    metadata.call !== call ||
    metadata.index !== index ||
    metadata.passes.length !== passes.length ||
    metadata.passes.some((entry, slot) =>
      entry.pass !== passes[slot] ||
      entry.byteLength !== pixelCount * (deep && entry.pass === "beauty" ? 8 : 4))
  )
    throw new Error(`Render checkpoint frame identity mismatch in ${target}`);
  let total: number = 0;
  for (const entry of metadata.passes) total += entry.byteLength;
  if (pixels.length !== total)
    throw new Error(`Render checkpoint frame identity mismatch in ${target}`);
  let offset: number = 0;
  return metadata.passes.map(({ byteLength: size, ...entry }) => {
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
  parts: readonly Uint8Array[],
): Promise<void> {
  const pending: string = path.join(staging, path.basename(target));
  await fs.writeFile(pending, parts);
  await fs.rename(pending, target);
}

interface IUnpackResult<T> {
  metadata: T;
  pixels: Buffer;
}
