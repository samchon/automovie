import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerStorage,
  IAutoMovieError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerJobRequest, IAutoMovieCompilerKeepRequest } from "../../session";
import { finding } from "../diagnostics/finding";
import { TrialExhausted } from "../job/TrialExhausted";
import type { IArchive } from "./IArchive";
import type { IArchiveRow } from "./IArchiveRow";
import type { IStore } from "./IStore";
import { archiveKey } from "./archiveKey";
import { createReadTable } from "./createReadTable";
import { describeSession } from "./describeSession";
import { digestContent } from "./digestContent";
import { payloadView } from "./inputs/payloadView";
import { releaseAll } from "./releaseAll";
import { readArchive } from "./readArchive";
import { requestTrial } from "./requestTrial";
import { rowKey } from "./rowKey";
import { writeArchive } from "./writeArchive";

/**
 * Run a request over the answers that an earlier process stored, and store what it asked
 * for. A fault of the storage costs work and never the result. A result that is not all
 * as declared is stored too, with its findings.
 */
export async function keepResult<
  Value,
  Finding extends IAutoMovieError,
  Fallback,
>(props: {
  readonly store: IStore;
  readonly identity: AutoMovieCompiler.IProps["identity"];
  readonly entry: string;

  /** Where the result stands in the declarations, for the findings of the storage. */
  readonly segments: readonly (string | number)[];

  /** Stable for one generation only. Null when the view or session closes. */
  readonly look: (source?: string) => object | number | null;
  readonly request: IAutoMovieCompilerKeepRequest<Value, Finding, Fallback>;
  readonly storage: IAutoMovieCompilerStorage;
}): Promise<IAutoMovieResult<
  IAutoMovieCompilerKeepRequest.IKept<Value>,
  Finding | IAutoMovieCompilerFinding<IAutoMovieCompilerKeepRequest.FindingKind>,
  IAutoMovieCompilerKeepRequest.IKept<NonNullable<Fallback>> | null
>> {
  type Problem = Finding | IAutoMovieCompilerFinding<IAutoMovieCompilerKeepRequest.FindingKind>;
  type Failure = IAutoMovieResult.IFailure<null, Problem>;
  const { store, identity, entry, segments, look, request, storage }: typeof props = props;
  const trial = requestTrial(store);
  using held = trial && holdArchive(trial);
  trial?.debit("occurrences");
  trial?.checkpoint?.("reading a stored archive");
  const tell = (
    kind: IAutoMovieCompilerKeepRequest.FindingKind,
    reason: string,
  ): IAutoMovieCompilerFinding<IAutoMovieCompilerKeepRequest.FindingKind> =>
    finding(
      kind,
      segments,
      [],
      entry,
      "Stored bytes of the present declarations",
      reason,
      kind === "stale"
        ? "Ask again."
        : "Check the identity and the storage of the session.",
    );
  const warnings: IAutoMovieCompilerFinding<IAutoMovieCompilerKeepRequest.FindingKind>[] = [];
  const warn = (reason: string): void => {
    warnings.push({ ...tell("storage", reason), severity: "warning" });
  };
  function beside(
    reported: readonly Finding[] = [],
  ): { readonly warnings?: readonly Problem[] } {
    return reported.length || warnings.length
      ? { warnings: [...reported, ...warnings] }
      : {};
  }
  function stale(
    reason: string,
    prior?: IAutoMovieResult<Value, Finding, Fallback>,
  ): Failure {
    return {
      success: false,
      value: null,
      errors: [
        ...(prior && !prior.success ? prior.errors : []),
        tell("stale", reason),
      ],
      ...beside(prior?.warnings),
    };
  }

  const { key, run } = request;
  const base = look();
  if (base === null)
    return stale("The session closed or its compiler bundle changed.");
  // A session snapshot has already sampled the host. Reading it again can
  // pair a different program with the generation that opened this request.
  const sampled = store.codeVersion !== undefined;
  const origin = sampled ? undefined : identity?.(entry);
  const production: string | undefined = origin?.productionDigest;
  const program = sampled ? store.bundle ?? null : origin ? describeSession(origin) : null;
  const sources: IArchive["sources"] = new Map();
  function isCurrent(): boolean {
    if (look() !== base) return false;
    for (const [source, observed] of sources)
      if (source !== entry && look(source) !== observed) return false;
    if (sampled) return true;
    const current: IAutoMovieCompilerStorage.IIdentity | undefined = identity?.(entry);
    return current === undefined ? program === null :
      current.productionDigest === production && describeSession(current) === program;
  }
  const address: string = digestContent([
    "kept-result:2",
    entry,
    key,
    program,
    ...(store.providerIdentity.digest ? [store.providerIdentity.digest] : []),
  ], trial);

  let expectedGeneration: string | null = null;
  let payload: Uint8Array | undefined;
  let damaged = false;
  // Without the generation that was read nobody knows what a write would replace.
  let isRead: boolean = identity !== undefined && store.providerIdentity.complete;
  if (!identity)
    warn("A result is stored only when the session has an identity.");
  else if (!store.providerIdentity.complete)
    warn("A result is stored only when all installed providers have portable versions.");
  else
    try {
      trial?.dispatch("reads");
      trial?.checkpoint?.("reading a stored archive");
      const read = storage.read;
      if (!isCurrent()) return stale("The declarations changed before the storage read.");
      const stored = await read.call(storage, address);
      if (stored !== null) {
        // Capture the generation with its payload. The host can reuse its
        // result object while the request runs or another writer publishes.
        const { generation, bytes, size } = stored;
        if (typeof generation !== "string")
          throw new TypeError("Missing stored archive generation");
        expectedGeneration = generation;
        const view = payloadView(bytes);
        const length: number = view.byteLength;
        if (size !== length) {
          damaged = true;
          warn(`Refused stored archive reporting ${size} bytes with a ${length}-byte payload.`);
        } else {
          const drop = trial?.hold(view.buffer);
          try {
            held?.copy(length);
            payload = new Uint8Array(view);
          } finally {
            drop?.();
          }
        }
      }
    } catch (error) {
      if (error instanceof TrialExhausted) throw error;
      isRead = false;
      damaged = true;
      warn(`The stored result could not be read: ${String(error)}.`);
    }
  trial?.checkpoint?.("verifying a stored archive");
  if (!isCurrent())
    return stale("The declarations changed while the storage was read.");

  const storedSize = payload?.length ?? 0;
  if (payload && trial) {
    trial.dispatch("verifications");
    trial.debit("traversed", storedSize);
    trial.checkpoint?.("verifying a stored archive");
  }
  const rows: readonly IArchiveRow[] = payload ? readArchive(payload, (reason) => {
    damaged = true;
    warn(reason);
  }, trial, held?.allocate, held?.expand) : [];
  if (held) {
    held.decoded();
    for (const row of rows) held.take(row.answer);
  }
  payload = undefined;
  const saved: Map<string, IArchiveRow[]> = new Map();
  const table: IArchive["table"] = createReadTable();
  for (const row of rows) {
    if (trial && !trial.debit("dependencies")) trial.checkpoint?.("indexing archive rows");
    const key: string = archiveKey(row.name, row.version);
    let bucket: IArchiveRow[] | undefined = saved.get(key);
    if (!bucket) {
      bucket = [];
      saved.set(key, bucket);
    }
    bucket.push(row);
  }
  // Unrequested versions need neither read identities nor payload comparisons.
  // Cold restoration and warm verification must use the same decision.
  let checked: WeakMap<IArchiveRow[], ReadonlyMap<IArchiveRow, string>> | undefined;
  let duplicates = false;
  let conflict = false;
  function lookup(key: string): IArchiveRow[] | undefined {
    const bucket = saved.get(key);
    if (!bucket || bucket.length < 2 || checked?.has(bucket)) return bucket;
    const keys = new Map<IArchiveRow, string>();
    const unique = new Map<string, IArchiveRow | null>();
    for (const row of bucket) {
      if (trial && !trial.debit("dependencies", 1 + row.reads.length)) trial.checkpoint?.("indexing archive rows");
      const address: string = rowKey(row, table);
      const previous: IArchiveRow | null | undefined = unique.get(address);
      if (previous === undefined) {
        unique.set(address, row);
        keys.set(row, address);
      }
      else if (previous && (previous.dependency !== row.dependency ||
          !sameBytes(previous.answer, row.answer, trial))) {
        damaged = true;
        if (trial && !conflict) {
          trial.debit("attempts");
          trial.dispatch("fallbacks");
        }
        conflict = true;
        warn(`Refused conflicting stored answers for "${row.name}" with identical reads.`);
        unique.set(address, null);
      }
    }
    // No interrupted comparison can certify a partially checked bucket.
    const accepted = unique.size === bucket.length
      ? bucket
      : [...unique.values()].filter((row): row is IArchiveRow => row !== null);
    if (accepted !== bucket) {
      duplicates = true;
      saved.set(key, accepted);
    }
    checked ??= new WeakMap();
    checked.set(accepted, keys);
    return accepted;
  }
  const archive: IArchive = {
    sources,
    table,
    saved,
    lookup,
    asked: new Map(),
    noted: new Map(),
    bases: { stamp: 0, known: new Map() },
    refused: [],
    validated: new WeakSet(),
  };
  const before: IArchive | undefined = store.archive;
  const previousTrial = store.keptTrial;
  // A refused store cannot consume records. Do not flatten or hash their reads.
  if (isRead) store.usedArchive = true;
  store.archive = isRead ? archive : undefined;
  store.keptTrial = trial ?? null;
  let made: IAutoMovieResult<Value, Finding, Fallback>;
  try {
    if (damaged && trial) {
      trial.debit("attempts");
      trial.dispatch("fallbacks");
    }
    trial?.checkpoint?.("running a stored result");
    if (!isCurrent()) return stale("The declarations changed before the request ran.");
    made = run.call(request);
  } finally {
    store.keptTrial = previousTrial;
    store.archive = before;
  }
  for (const reason of archive.refused) warn(reason);
  if (!isCurrent())
    return stale("The declarations changed while the request ran.", made);
  if (!made.success && (made.value === null || made.value === undefined)) {
    trial?.checkpoint?.("delivering a stored archive");
    if (!isCurrent()) return stale("The declarations changed before delivery.", made);
    return { ...made, value: null, ...beside(made.warnings) };
  }

  let isRestored: boolean = false;
  let size: number = 0;
  if (isRead && archive.asked.size === 0) {
    warn("The result asked the session for nothing that can be stored.");
  } else if (isRead) {
    const askedBuckets: Set<string> = new Set();
    if (trial && !trial.debit("dependencies", archive.asked.size)) trial.checkpoint?.("indexing archive rows");
    for (const row of archive.asked.values())
      askedBuckets.add(archiveKey(row.name, row.version));
    let warmMismatch = false;
    const known: Map<string, Uint8Array> = new Map();
    const encoded: Map<string, Uint8Array> = new Map();
    for (const bucketKey of askedBuckets) {
      if (trial && !trial.debit("dependencies")) trial.checkpoint?.("indexing archive rows");
      const bucket = lookup(bucketKey);
      if (!bucket) continue;
      const keys = checked?.get(bucket);
      for (let i: number = 0; i < bucket.length; ++i) {
        const row: IArchiveRow = bucket[i]!;
        const prior = keys?.get(row);
        if (trial && !trial.debit("dependencies", prior === undefined ? 1 + row.reads.length : 1)) trial.checkpoint?.("indexing archive rows");
        const key = prior ?? rowKey(row, table);
        const asked = archive.asked.get(key);
        if (!asked || known.has(key)) continue;
        if (asked.dependency !== undefined && asked.dependency !== row.dependency) {
          warmMismatch = true;
          if (row.dependency !== undefined)
            warn(`Refused stored answer row "${row.name}": dependency identity mismatch.`);
          continue;
        }
        if (!archive.validated.has(row)) {
          trial?.dispatch("verifications");
          let expected: Uint8Array | undefined = encoded.get(key);
          if (expected === undefined) {
            expected = AutoMovieGeometryPlainContentOperations.encodePlainContent(asked.answer, undefined, undefined, trial).bytes;
            held?.take(expected);
            encoded.set(key, expected);
          }
          if (!sameBytes(row.answer, expected, trial)) {
            warmMismatch = true;
            warn(
              `Refused stored answer row "${row.name}" (${row.answer.byteLength} bytes): payload mismatch on warm verification.`,
            );
            continue;
          }
          archive.validated.add(row);
        }
        known.set(key, row.answer);
      }
    }
    isRestored =
      !damaged &&
      !duplicates &&
      !warmMismatch &&
      archive.refused.length === 0 &&
      known.size === archive.asked.size;
    size = isRestored ? storedSize : 0;
    if (!isRestored) {
      // A warm answer avoided restoration. Only now can its stored copy fail verification.
      if (warmMismatch && trial) {
        trial.debit("attempts");
        trial.dispatch("fallbacks");
      }
      trial?.checkpoint?.("encoding a stored archive");
      const bytes: Uint8Array = writeArchive(
        [...archive.asked].map(([key, row]) => {
          const prior = known.get(key) ?? encoded.get(key);
          if (prior) return { ...row, answer: prior };
          const answer = AutoMovieGeometryPlainContentOperations.encodePlainContent(row.answer, undefined, undefined, trial).bytes;
          held?.take(answer);
          return { ...row, answer };
        }),
        trial,
      );
      held?.take(bytes);
      const length: number = bytes.length;
      // Encoding can demand a deferred field. Validate the generation again
      // before transferring the bytes to the conditional writer.
      if (!isCurrent())
        return stale("The declarations changed while the result was encoded.", made);
      let vetoed = false;
      const current = (): boolean => {
        if (!vetoed && !isCurrent()) vetoed = true;
        return !vetoed;
      };
      try {
        trial?.dispatch("publications");
        trial?.debit("traversed", length);
        trial?.checkpoint?.("publishing a stored archive");
        const write = storage.store;
        if (!current()) return stale("The declarations changed before publication.", made);
        const accepted = await write.call(storage, { address, expected: expectedGeneration, bytes, current });
        if (accepted) size = length;
        else if (!vetoed) warn("Another process wrote the stored result first.");
      } catch (error) {
        if (error instanceof TrialExhausted) throw error;
        warn(`The result could not be stored: ${String(error)}.`);
      }
      if (!current())
        return stale("The declarations changed while the result was stored.", made);
    }
  }
  trial?.checkpoint?.("delivering a stored archive");
  if (!isCurrent())
    return stale("The declarations changed while the stored result was verified.", made);
  const kept: Omit<IAutoMovieCompilerKeepRequest.IKept<never>, "value"> = {
    type: isRestored ? "restored" : "rebuilt",
    address,
    size,
  };
  return made.success
    ? {
        success: true,
        value: { ...kept, value: made.value },
        ...beside(made.warnings),
      }
    : {
        success: false,
        value: { ...kept, value: made.value! },
        errors: made.errors,
        ...beside(made.warnings),
      };
}

/** Exact byte-for-byte equality between two Uint8Array payloads. */
function sameBytes(left: Uint8Array, right: Uint8Array, trial?: IAutoMovieCompilerJobRequest.ITrial): boolean {
  if (left.byteLength !== right.byteLength) return false;
  for (let index = 0; index < left.byteLength; ++index) {
    if (trial) {
      if (!trial.debit("operations")) trial.checkpoint?.("comparing archived bytes");
      if (!trial.debit("traversed", 2)) trial.checkpoint?.("comparing archived bytes");
    }
    if (left[index] !== right[index]) return false;
  }
  return true;
}

/** The envelope overlaps its decoded rows. A pending writer can still read the published bytes. */
function holdArchive(trial: IAutoMovieCompilerJobRequest.ITrial) {
  let release: (() => void) | undefined;
  const rows: (() => void)[] = [];
  const decoding: (() => void)[] = [];
  return {
    allocate(length: number): void {
      trial.checkpoint?.("decoding a stored archive", length);
      decoding.push(trial.reserve(length));
    },
    expand(length: number): void {
      trial.checkpoint?.("expanding archive reads", length);
      rows.push(trial.reserve(length));
    },
    copy(length: number): void {
      trial.debit("operations", length);
      trial.debit("traversed", length);
      trial.checkpoint?.("copying a stored archive", length);
      release = trial.reserve(length);
    },
    take(view: Uint8Array): void {
      rows.push(trial.hold(view.buffer));
    },
    decoded(): void {
      if (release) decoding.push(release);
      release = undefined;
      releaseAll(decoding);
    },
    [Symbol.dispose](): void {
      releaseAll(release ? [release] : [], decoding, rows);
    },
  };
}
