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
import { readErrorCode } from "../file/readErrorCode";
import { touchFile } from "../file/touchFile";
import type { IOpenRenderCheckpointResult } from "./IOpenRenderCheckpointResult";
import type { IRenderInputs } from "./IRenderInputs";
import { holdCheckpointSession } from "./holdCheckpointSession";
import { releaseRenderOutput } from "./releaseRenderOutput";
import { renderPartition } from "./renderPartition";
import { renderSpanKeys } from "./renderSpanKeys";
import { reserveRenderOutput } from "./reserveRenderOutput";
import { validRenderSchedule } from "./validRenderSchedule";

/**
 * One render owns the checkpoint directory until its session closes.
 *
 * A stored file that cannot be used, such as a damaged one, is drawn again. It
 * stays beside the new one as `<name>.damaged`, and the receipt names it.
 */
export async function openRenderCheckpoint(
  props: Pick<AutoMovieHostRender.IRenderVideoInput,
    "root" | "subject" | "props" | "background" | "passes" | "tracks" | "pose" | "flow" | "signal">,
  input: AutoMovieHostRender.ICheckpoint,
  profile: Omit<IAutoMovieRenderSpec, "frameFormat">,
  open: () => Promise<AutoMovieHostRender.IRenderVideoSession>,
  inputs?: IRenderInputs,
): Promise<IOpenRenderCheckpointResult> {
  const { identity, rendererIdentity, directory: folder } = input;
  const { signal } = props;
  const mounted = inputs?.mounted;
  let detached: boolean = false;
  function checkMount(): void {
    if (mounted && (detached || !mounted.active())) {
      detached = true;
      throw new Error("The checkpoint's draw session is no longer mounted.");
    }
  }
  checkMount();
  signal?.throwIfAborted();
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
  const recoveryFile: string = path.join(directory, RECOVERY_FILE);
  async function fresh(refusal: string): Promise<IOpenRenderCheckpointResult> {
    signal?.throwIfAborted();
    return {
      session: holdCheckpointSession(await open(), mounted && checkMount),
      receipt: { directory, identity, reusedFrames: [], inheritedFrames: [], retainedFrames: [], redrawn: [] },
      refusal,
    };
  }
  // A production file scan proves neither the mounted scene nor the state
  // its callbacks read. Even a matching manifest must not skip this mount.
  // A direct render supplies the exact input and renderer identities itself.
  if (inputs !== undefined && (!inputs.environment || inputs.identity !== identity))
    return fresh(inputs.identity !== identity
      ? "The render inputs changed. Drawing live without a checkpoint."
      : "Production callbacks can read inputs outside the file scan. Drawing live without a checkpoint.");
  if (inputs?.current && !(await inputs.current()))
    throw new Error("The render inputs changed before checkpoint admission.");
  // Snapshot the plain request before any asynchronous lookup. Cloning
  // first would silently strip the behaviour of a class-valued property.
  let request: readonly string[];
  try {
    request = [hashBytes(AutoMovieCompiler.encode([
      rendererIdentity, props.subject, props.props, props.background ?? "scene",
      props.passes ?? [], props.tracks ?? [], props.pose ?? "bone-segments",
      props.flow === true, profile,
    ]))];
  } catch (cause) {
    if (!(cause instanceof TypeError)) throw cause;
    return fresh("The render request contains opaque values. Drawing live without a checkpoint.");
  }
  const signature: string = hashBytes(AutoMovieCompiler.encode([
    4, identity, inputs?.environment, inputs?.sdk, inputs && [...inputs.files], ...request,
  ]));
  await fs.mkdir(directory, { recursive: true });
  const staging: string = await fs.mkdtemp(path.join(directory, ".render-"));
  const lock: string = path.join(directory, ".render-checkpoint");
  let ticket: string | undefined;
  let previous: IPreviousFrames | undefined;
  // Keep output from mutable inputs private until their last read. A crashed
  // or superseded attempt cannot publish its writes into a later retry.
  const pending = new Map<string, { file: string; next: number | undefined }>();
  const deferred: boolean = Boolean(inputs?.current || mounted);
  let serial = 0;
  let admitted = false;
  let stagedRecovery: string | undefined;
  async function stageFile(target: string, parts: readonly Uint8Array[]): Promise<string> {
    const file = path.join(staging, `${++serial}-${path.basename(target)}`);
    await fs.writeFile(file, parts, { signal, flag: "wx" });
    signal?.throwIfAborted();
    checkMount();
    return file;
  }
  async function retain(target: string, parts: readonly Uint8Array[], next?: number): Promise<void> {
    const file = await stageFile(target, parts);
    if (deferred) pending.set(target, { file, next });
    else await fs.rename(file, target);
  }
  async function removeRecovery(): Promise<void> {
    await fs.unlink(recoveryFile).catch((error: unknown): void => {
      if (readErrorCode(error) !== "ENOENT") throw error;
    });
  }
  async function readRecovery(): Promise<IRecovery | null> {
    try {
      if (!(await fs.lstat(recoveryFile)).isFile()) return null;
      const bytes: Buffer = await fs.readFile(recoveryFile, { signal });
      signal?.throwIfAborted();
      const { metadata, pixels }: IUnpackResult<unknown> = unpack<unknown>(bytes, recoveryFile);
      if (pixels.length || !validRecovery(metadata) || metadata.signature !== signature)
        return null;
      return metadata;
    } catch (error) {
      signal?.throwIfAborted();
      if (readErrorCode(error) === "ENOENT") return null;
      return null;
    }
  }
  // The draw session's open, once begun.
  let opening: Promise<AutoMovieHostRender.IRenderVideoSession> | undefined;
  async function close(): Promise<void> {
    const failures: unknown[] = [];
    async function finish(action: () => Promise<void>): Promise<void> {
      try {
        await action();
      } catch (cause) {
        failures.push(cause);
      }
    }
    await finish(async () => {
      // A session that failed to open has nothing to close; its failure
      // reached the call that opened it.
      const session: AutoMovieHostRender.IRenderVideoSession | undefined =
        await opening?.catch((): undefined => undefined);
      // Closing a valid mount itself makes it inactive. Check ownership
      // first, then release it even when it was lost during the last read.
      if (admitted && mounted) await finish(async () => checkMount());
      await session?.close();
      if (admitted && !failures.length && (inputs?.current || mounted) && !signal?.aborted) {
        if (inputs?.current && !(await inputs.current()))
          throw new Error("Render inputs changed. Discarding this attempt's checkpoint writes.");
        signal?.throwIfAborted();
        // A new generation is discoverable only after its frames are in place.
        // Cancellation can prevent installation, but cannot interrupt it
        // between a frame and the manifest that names its generation.
        const recovery = stagedRecovery;
        if (recovery !== undefined) await removeRecovery();
        for (const [target, { file }] of [...pending].reverse())
          await fs.rename(file, target);
        if (recovery !== undefined) {
          await fs.rename(recovery, recoveryFile);
          stagedRecovery = undefined;
        }
      }
    });
    const sibling = previous;
    if (sibling) await finish(() => releaseRenderOutput(sibling.lock, sibling.ticket));
    if (ticket !== undefined) await finish(() => releaseRenderOutput(lock, ticket));
    await finish(() => fs.rm(staging, { recursive: true }));
    if (failures.length === 1) throw failures[0];
    if (failures.length)
      throw new AggregateError(failures, "Render checkpoint cleanup failed.", { cause: failures[0] });
  }
  const receipt: IOpenRenderCheckpointResult["receipt"] = {
    directory,
    identity,
    reusedFrames: [],
    inheritedFrames: [],
    retainedFrames: [],
    redrawn: [],
  };
  let reading = 0;
  const damaged: number[] = [];
  /** What `decode` reads from a stored file, or null with the file set aside. */
  async function readKept<T>(
    target: string,
    decode: (bytes: Buffer) => T,
  ): Promise<T | null> {
    const order = reading++;
    let bytes: Buffer;
    try {
      if (!(await fs.lstat(target)).isFile())
        throw new Error(`Expected a regular checkpoint file at ${target}`);
      bytes = await fs.readFile(target, { signal });
    } catch (error) {
      if (readErrorCode(error) === "ENOENT") return null;
      throw error;
    }
    signal?.throwIfAborted();
    try {
      return decode(bytes);
    } catch (error) {
      const base = target.replace(/\.bin$/u, ".damaged");
      let file = base;
      // Never overwrite evidence from a previous damaged generation.
      for (let i = 1; ; ++i) {
        try {
          await fs.link(target, file);
          break;
        } catch (cause) {
          if (readErrorCode(cause) !== "EEXIST") throw cause;
          file = `${base}.${i}`;
        }
      }
      await fs.unlink(target);
      // Damage notifications follow requests even when disk reads finish out of order.
      let at = damaged.length;
      while (at && damaged[at - 1]! > order) --at;
      damaged.splice(at, 0, order);
      receipt.redrawn.splice(at, 0, {
        file,
        reason: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }
  try {
    ticket = await reserveRenderOutput(staging, lock, directory);
    const manifestFile: string = path.join(directory, "manifest.bin");
    const redrawnBefore: number = receipt.redrawn.length;
    const stored: IManifest | null = await readKept(
      manifestFile,
      (bytes: Buffer): IManifest => {
        const { metadata, pixels }: IUnpackResult<IManifest> = unpack<IManifest>(
          bytes,
          manifestFile,
        );
        if (pixels.length || !validManifest(metadata))
          throw new Error(`Invalid render checkpoint manifest in ${manifestFile}`);
        return metadata;
      },
    );
    const manifestDamaged: boolean = receipt.redrawn.length > redrawnBefore;
    if (stored !== null && stored.signature !== signature)
      throw new Error(`Render checkpoint identity changed in ${directory}`);
    let manifest: IManifest;
    if (stored === null) {
      const recovery: IRecovery | null = manifestDamaged ? await readRecovery() : null;
      opening = open();
      const session: AutoMovieHostRender.IRenderVideoSession = await opening;
      const snapshot = structuredClone(session.subject);
      const keys = inputs !== undefined
        ? await renderSpanKeys(props.root, inputs, request, session.backend, snapshot)
        : undefined;
      const candidate = (generation: string): IManifest => ({
        version: 4,
        generation,
        signature,
        backend: session.backend,
        subject: snapshot,
        depth: session.depth !== undefined,
        ...(keys === undefined ? {} : { keys }),
      });
      manifest = candidate(ticket);
      if (recovery !== null && recovery.signature === signature) {
        const recovered: IManifest = candidate(recovery.generation);
        if (validManifest(recovered) &&
            (props.subject === null || recovered.subject.name === props.subject) &&
            hashBytes(AutoMovieCompiler.encode(recovered)) === recovery.manifestDigest)
          manifest = recovered;
      }
      if (!validManifest(manifest) ||
          (props.subject !== null && manifest.subject.name !== props.subject))
        throw new Error("Invalid render checkpoint subject");
    } else {
      manifest = stored;
      const keys = inputs === undefined ? undefined :
        await renderSpanKeys(props.root, inputs, request, stored.backend, stored.subject);
      if ((props.subject !== null && manifest.subject.name !== props.subject) ||
          JSON.stringify(keys) !== JSON.stringify(stored.keys))
        throw new Error(`Render checkpoint dependencies changed in ${directory}`);
    }
    checkMount();
    const { subject, backend }: IManifest = manifest;
    if (mounted && (mounted.backend !== backend || mounted.depth !== manifest.depth ||
        mounted.subject !== hashBytes(AutoMovieCompiler.encode(subject))))
      throw new Error(`The mounted renderer does not match the checkpoint in ${directory}`);
    // A complete local replay needs no sibling directory or lease. All
    // simultaneous misses share the same acquisition and source generation.
    let borrowing: Promise<IPreviousFrames | undefined> | undefined;
    function borrow(): Promise<IPreviousFrames | undefined> {
      borrowing ??= previousFrames(directory, staging, manifest).then((source) => {
        previous = source;
        return source;
      });
      return borrowing;
    }
    const clock = AutoMovieCompiler.statelessFilm().clock;
    const rate = subject.schedule?.rate ?? clock.rate(subject.fps).value;
    if (!rate) throw new Error("Invalid checkpoint frame rate");
    if (stored === null) {
      // A new generation replaces older recovery evidence before its manifest
      // is published, then publishes its own record after it.
      const file: string = await stageFile(recoveryFile, pack(recoveryOf(manifest)));
      if (deferred) stagedRecovery = file;
      else await removeRecovery();
      await retain(manifestFile, pack(manifest));
      if (!deferred) await fs.rename(file, recoveryFile);
    } else {
      await touchFile(manifestFile);
      const file: string = await stageFile(recoveryFile, pack(recoveryOf(manifest)));
      await fs.rename(file, recoveryFile);
    }
    const frameIdentity: string = hashBytes(AutoMovieCompiler.encode(manifest));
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
    function nativeIndex(seconds: number): number | null {
      if (!(seconds >= 0 && seconds < subject.durationSeconds))
        return null;
      if (subject.schedule) {
        const frames = subject.schedule.frames;
        let first = 0;
        let end = frames.length;
        while (first < end) {
          const middle = Math.floor((first + end) / 2);
          if (frames[middle]!.productionSecond < seconds) first = middle + 1;
          else end = middle;
        }
        return Object.is(frames[first]?.productionSecond, seconds) ? first : null;
      }
      const index: number | null = seconds === 0
        ? 0
        : clock.frameCount(seconds, rate!, "exact").value;
      if (index === null || !Object.is(clock.seconds(index, rate!).value, seconds))
        return null;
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
              hashBytes(AutoMovieCompiler.encode({ ...manifest, subject: session.subject })) !== frameIdentity ||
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
    function reserveTurn(): IRenderTurn {
      signal?.throwIfAborted();
      checkMount();
      const before: Promise<void> = issued;
      let release!: () => void;
      const turn = new Promise<void>((resolve) => { release = resolve; });
      // A hit can end its own turn before an older miss is known. Keep
      // that older turn in the chain until it too has been issued.
      issued = Promise.all([before, turn]).then(() => undefined);
      return {
        async session() {
          await before;
          signal?.throwIfAborted();
          const session = await live();
          signal?.throwIfAborted();
          checkMount();
          return session;
        },
        release,
      };
    }
    // Concurrent calls for the same index can request different passes.
    // Only the first may replace its file. Other calls still draw in order.
    const active = new Set<string>();
    signal?.throwIfAborted();
    admitted = true;
    return {
      receipt,
      session: holdCheckpointSession({
        subject: structuredClone(subject),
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
          const draw = (session: AutoMovieHostRender.IRenderVideoSession) =>
            session.frame(seconds, passes, inspectionDiagnostics, background, diagnosticPass, options);
          // Reads overlap, but neither picks nor misses may overtake a slow
          // local read. Release the turn as soon as the draw has been issued.
          const turn = reserveTurn();
          let owned: string | undefined;
          try {
            let index: number;
            let target: string;
            let call: string;
            let inherited: IAutoMovieDrawnPass[] | null = null;
            let drawing: Promise<IAutoMovieDrawnPass[]> | undefined;
            try {
              if (options?.pick !== undefined) {
                return draw(await turn.session());
              }
              const frame = nativeIndex(seconds);
              if (frame === null)
                throw new Error(`Render checkpoint time ${seconds} is outside the native clock`);
              index = frame;
              target = path.join(directory, `frame-${index}.bin`);
              if (active.has(target))
                return draw(await turn.session());
              owned = target;
              active.add(target);
              call = hashBytes(
                AutoMovieCompiler.encode([seconds, passes, inspectionDiagnostics, background, diagnosticPass, options]),
              );
              if (kept.has(index)) {
                const staged = pending.get(target);
                const decode = (bytes: Buffer) =>
                  decodeFrame(bytes, target, subject, index, passes, frameIdentity, call, deep);
                const pictures = staged
                  ? decode(await fs.readFile(staged.file, { signal }))
                  : await readKept(target, decode);
                // A different pass list or diagnostic request is a valid
                // drawing of this index. Leave its slot intact for its owner.
                if (pictures === undefined) return draw(await turn.session());
                if (pictures !== null) {
                  checkMount();
                  record(receipt.reusedFrames, index);
                  record(receipt.retainedFrames, index);
                  return pictures;
                }
                kept.delete(index);
              }
              const source = manifest.keys && await borrow();
              if (source?.covers(index, seconds))
                inherited = await readPrevious(source, subject, index, passes, call, deep);
              if (inherited === null) drawing = draw(await turn.session());
            } finally {
              turn.release();
            }
            const drawn: IAutoMovieDrawnPass[] = inherited ?? await drawing!;
            checkMount();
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
                pixels.byteLength !== pixels.length ||
                pixels.length !== pixelCount * (deep && entry.pass === "beauty" ? 8 : 4)
              ) throw invalid();
              pictures.push({ ...entry, picture: { width, height, pixels } });
              metadata.passes.push({ ...entry, byteLength: pixels.byteLength });
              slices.push(new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength));
            }
            await retain(target, pack(metadata, slices));
            if (inherited !== null) {
              record(receipt.reusedFrames, index);
              record(receipt.inheritedFrames, index);
            }
            record(receipt.retainedFrames, index);
            kept.add(index);
            return pictures;
          } finally {
            if (owned !== undefined) active.delete(owned);
          }
        },
        // A kept film's ranges are measured again; they belong to no frame.
        // Define `depth` only when the wrapped session supports it, so a
        // session without depth keeps its single-picture relative fallback.
        ...(manifest.depth === false
          ? {}
          : {
              async depth(call, what) {
                const request = { ...call };
                const turn = reserveTurn();
                try {
                  const session = await turn.session();
                  if (session.depth === undefined)
                    throw new Error("The draw session measures no depth.");
                  return session.depth(request, what);
                } finally {
                  turn.release();
                }
              },
            }),
        async flow(call, what): Promise<Float32Array> {
          const { seconds, next, width, height } = call;
          const index = nativeIndex(seconds);
          const following = nativeIndex(next);
          const turn = reserveTurn();
          let owned: string | undefined;
          try {
            let target: string;
            let metadata: IFlow;
            let inherited: Float32Array | null | undefined;
            let drawing: Promise<Float32Array> | undefined;
            try {
              if (index === null)
                throw new Error(`Render checkpoint time ${seconds} is outside the native clock`);
              // Files are keyed by start index alone. Only a native forward
              // interval with this raster may consult or retain one; decodeFlow
              // validates the exact endpoint, identity, raster and padding.
              if (following === null || following <= index ||
                  width !== subject.width || height !== subject.height) {
                return (await turn.session()).flow({ seconds, next, width, height }, what);
              }
              target = path.join(directory, `flow-${index}.bin`);
              if (active.has(target))
                return (await turn.session()).flow({ seconds, next, width, height }, what);
              owned = target;
              active.add(target);
              metadata = { index, identity: frameIdentity, seconds, next, width, height, aligned: true };
              if (keptFlows.has(index)) {
                const staged = pending.get(target);
                // A private slot may hold a valid flow for a different endpoint.
                // Replace it only after the new drawing succeeds.
                const kept = !staged
                  ? await readKept(target, (bytes) => decodeFlow(bytes, target, metadata))
                  : Object.is(staged.next, next)
                    ? decodeFlow(await fs.readFile(staged.file, { signal }), target, metadata)
                    : null;
                if (kept !== null) {
                  checkMount();
                  return kept;
                }
                // Keep the index until a new flow commits. A different endpoint
                // may still be readable if drawing or publication fails.
              }
              const source = manifest.keys && await borrow();
              if (source?.covers(index, seconds) && source.covers(following, next)) {
                const file = path.join(source.directory, `flow-${index}.bin`);
                try {
                  if ((await fs.lstat(file)).isFile())
                    inherited = decodeFlow(await fs.readFile(file), file, {
                      ...metadata, identity: source.identity,
                    });
                } catch {
                  // A missing or damaged sibling remains untouched.
                }
              }
              if (!inherited)
                drawing = (await turn.session()).flow({ seconds, next, width, height }, what);
            } finally {
              turn.release();
            }
            const flow = inherited ?? await drawing!;
            checkMount();
            if (!(flow instanceof Float32Array) || flow.length !== width * height * 2)
              throw new Error(`Render checkpoint flow ${index} has an unexpected raster`);
            await retain(
              target,
              pack(metadata, [
                new Uint8Array(flow.buffer, flow.byteOffset, flow.byteLength),
              ]),
              next,
            );
            keptFlows.add(index);
            return flow;
          } finally {
            if (owned !== undefined) active.delete(owned);
          }
        },
      }, mounted && checkMount),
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

/** Evidence of the last committed manifest generation, tied to its digest and inputs. */
const RECOVERY_FILE: string = "manifest.recovery";

interface IRecovery {
  version: 1;
  generation: string;
  signature: string;
  manifestDigest: string;
}

function recoveryOf(manifest: IManifest): IRecovery {
  return {
    version: 1,
    generation: manifest.generation,
    signature: manifest.signature,
    manifestDigest: hashBytes(AutoMovieCompiler.encode(manifest)),
  };
}

function validRecovery(recovery: unknown): recovery is IRecovery {
  if (recovery === null || typeof recovery !== "object") return false;
  const { version, generation, signature, manifestDigest } = recovery as Partial<IRecovery>;
  return version === 1 &&
    typeof generation === "string" &&
    /^owner-\d+-\.render-[a-z0-9]+$/iu.test(generation) &&
    typeof signature === "string" && /^[a-f0-9]{64}$/u.test(signature) &&
    typeof manifestDigest === "string" && /^[a-f0-9]{64}$/u.test(manifestDigest);
}

interface IRenderTurn {
  session(): Promise<AutoMovieHostRender.IRenderVideoSession>;
  release(): void;
}

interface IManifest {
  version: 4;
  /** A rebuilt manifest must never adopt orphaned frames from its predecessor. */
  generation: string;
  signature: string;
  backend: string;
  subject: IAutoMovieCaptureSubject;
  depth: boolean;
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
  /** New files pad the encoded header to the next float boundary. */
  aligned?: true;
  index: number;
  identity: string;
  seconds: number;
  next: number;
  width: number;
  height: number;
}

interface IPreviousFrames {
  directory: string;
  lock: string;
  ticket: string;
  identity: string;
  covers(index: number, seconds: number): boolean;
}

function validManifest(manifest: IManifest): boolean {
  const { subject, keys } = manifest;
  if (manifest.version !== 4 ||
      typeof manifest.generation !== "string" ||
      !/^owner-\d+-\.render-[a-z0-9]+$/iu.test(manifest.generation) ||
      !/^[a-f0-9]{64}$/u.test(manifest.signature) ||
      typeof manifest.backend !== "string" || !manifest.backend.trim() ||
      typeof manifest.depth !== "boolean" || !subject ||
      typeof subject.name !== "string" ||
      ![subject.width, subject.height].every((side) => Number.isSafeInteger(side) && side > 0) ||
      !Number.isSafeInteger(subject.width * subject.height * 8) ||
      typeof subject.fps !== "number" || !(subject.fps > 0 && subject.fps < Infinity) ||
      typeof subject.durationSeconds !== "number" ||
      !(subject.durationSeconds >= 0 && subject.durationSeconds < Infinity))
    return false;
  const schedule = subject.schedule;
  if (schedule !== undefined && (
    !schedule?.rate || schedule.rate.numerator / schedule.rate.denominator !== subject.fps ||
    schedule.terminal !== subject.durationSeconds
  )) return false;
  if (keys === undefined) return schedule === undefined || validRenderSchedule(schedule);
  const spans = renderPartition(subject.schedule);
  if (!spans || !Array.isArray(keys) || keys.length !== spans.length) return false;
  return spans.every((span, i) => {
    const key = keys[i];
    if (key === null) return true;
    return typeof key === "string" && /^[a-f0-9]{64}$/u.test(key) &&
      span.complete === true && typeof span.identity === "string" &&
      /^sha256:[a-f0-9]{64}$/u.test(span.identity) && Array.isArray(span.files) &&
      span.files.every((file, j) => typeof file === "string" &&
        (j === 0 || file > span.files[j - 1]!));
  });
}

function decodeFlow(bytes: Buffer, target: string, metadata: IFlow): Float32Array | null {
  const stored = unpack<IFlow>(bytes, target);
  const padding = stored.metadata.aligned === true
    ? flowPadding(bytes.length - stored.pixels.length)
    : 0;
  if (
    stored.metadata.identity !== metadata.identity ||
    stored.metadata.index !== metadata.index ||
    !Object.is(stored.metadata.seconds, metadata.seconds) ||
    !Number.isFinite(stored.metadata.next) || stored.metadata.next <= stored.metadata.seconds ||
    stored.metadata.width !== metadata.width ||
    stored.metadata.height !== metadata.height ||
    stored.pixels.length !== padding + metadata.width * metadata.height * 8 ||
    stored.pixels.subarray(0, padding).some((value) => value !== 0)
  )
    throw new Error(`Render checkpoint flow identity mismatch in ${target}`);
  // A valid flow for another interval stays committed until replacement succeeds.
  if (!Object.is(stored.metadata.next, metadata.next)) return null;
  // Each read owns its bytes. An unaligned header still needs an aligned copy.
  const pixels = stored.pixels.subarray(padding);
  return pixels.byteOffset % Float32Array.BYTES_PER_ELEMENT === 0
    ? new Float32Array(pixels.buffer, pixels.byteOffset, pixels.byteLength / Float32Array.BYTES_PER_ELEMENT)
    : new Float32Array(new Uint8Array(pixels).buffer);
}

/**
 * Inspect one prior manifest, the most recently used unlocked checkpoint.
 * The key includes both ends, so a matching span covers the same indices
 * even if an earlier span split. Never enumerate the previous film's pixels.
 */
async function previousFrames(
  directory: string,
  staging: string,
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
  const lock = path.join(latest, ".render-checkpoint");
  let ticket: string | undefined;
  let held: boolean = false;
  try {
    // Keep the same manifest and files alive across concurrent trim and retries.
    ticket = await reserveRenderOutput(staging, lock, latest);
    if (!(await fs.lstat(file)).isFile()) return;
    const { metadata, pixels } = unpack<IManifest>(await fs.readFile(file), file);
    if (pixels.length || !validManifest(metadata) || !metadata.keys ||
        metadata.generation === manifest.generation ||
        metadata.backend !== manifest.backend || metadata.depth !== manifest.depth ||
        metadata.subject.width !== manifest.subject.width ||
        metadata.subject.height !== manifest.subject.height ||
        metadata.subject.name !== manifest.subject.name) return;
    const previous = renderPartition(metadata.subject.schedule);
    const current = renderPartition(manifest.subject.schedule);
    if (!previous || !current) return;
    const frames = metadata.subject.schedule!.frames;
    const ranges: { startFrame: number; endFrame: number }[] = [];
    let prior = 0;
    for (const [i, span] of current.entries()) {
      while (prior < previous.length && previous[prior]!.startFrame < span.startFrame) ++prior;
      const source = previous[prior];
      const key = manifest.keys?.[i];
      if (!key || !source || key !== metadata.keys[prior] ||
          source.startFrame !== span.startFrame || source.endFrame !== span.endFrame ||
          source.identity !== span.identity ||
          JSON.stringify(source.files) !== JSON.stringify(span.files)) continue;
      ranges.push(source);
    }
    if (!ranges.length) return;
    function covers(index: number, seconds: number): boolean {
      if (!Object.is(frames[index]?.productionSecond, seconds)) return false;
      let first = 0;
      let last = ranges.length;
      while (first < last) {
        const middle = Math.floor((first + last) / 2);
        const range = ranges[middle]!;
        if (index < range.startFrame) last = middle;
        else if (index >= range.endFrame) first = middle + 1;
        else return true;
      }
      return false;
    }
    const identity = hashBytes(AutoMovieCompiler.encode(metadata));
    held = true;
    return { directory: latest, lock, ticket, covers, identity };
  } catch {
    // A damaged or evicted sibling is a cache miss. Only its owner repairs it.
    return;
  } finally {
    if (!held && ticket !== undefined) await releaseRenderOutput(lock, ticket);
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
    return decodeFrame(await fs.readFile(file), file, subject, index, passes, previous.identity, call, deep) ?? null;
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
  // A JSON round trip changes signed zero, typed data and absent fields in
  // diagnostics. Use one lossless encoding for both identity and replay.
  const encoded: Uint8Array = AutoMovieCompiler.encode(metadata);
  const size = 68 + encoded.length;
  const padding = "aligned" in metadata && metadata.aligned === true ? flowPadding(size) : 0;
  const head: Buffer = Buffer.allocUnsafe(size + padding);
  if (padding) head.fill(0, size);
  head.writeUInt32BE(encoded.length, 64);
  head.set(encoded, 68);
  const digest: Hash = createHash("sha256").update(head.subarray(64));
  for (const slice of pixels) digest.update(slice);
  head.write(digest.digest("hex"), 0, 64, "ascii");
  return [head, ...pixels];
}

function flowPadding(size: number): number {
  const width = Float32Array.BYTES_PER_ELEMENT;
  return (width - size % width) % width;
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
    metadata: AutoMovieCompiler.decode(payload.subarray(4, end)) as T,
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
): IAutoMovieDrawnPass[] | undefined {
  const { metadata, pixels }: IUnpackResult<IFrame> = unpack<IFrame>(
    file,
    target,
  );
  if (metadata.identity === identity && metadata.index === index &&
      typeof metadata.call === "string" && /^[a-f0-9]{64}$/u.test(metadata.call) &&
      metadata.call !== call) return undefined;
  const pixelCount: number = subject.width * subject.height;
  if (
    metadata.identity !== identity ||
    metadata.call !== call ||
    metadata.index !== index ||
    !Array.isArray(metadata.passes) || metadata.passes.length !== passes.length ||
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

interface IUnpackResult<T> {
  metadata: T;
  pixels: Buffer;
}
