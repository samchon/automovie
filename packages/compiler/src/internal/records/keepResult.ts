import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerStorage,
  IAutoMovieError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerKeepRequest } from "../../session";
import { finding } from "../diagnostics/finding";
import type { IArchive } from "./IArchive";
import type { IArchiveRow } from "./IArchiveRow";
import type { IStore } from "./IStore";
import { archiveKey } from "./archiveKey";
import { readArchive } from "./readArchive";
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

  /** The declarations now, another object after each edit. Null when they are gone. */
  readonly look: () => object | null;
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

  const base: object | null = look();
  if (base === null)
    return stale("The session closed or its compiler bundle changed.");
  const program: string | null = identity
    ? describeSession(identity(entry))
    : null;
  const isCurrent = (): boolean =>
    look() === base &&
    (identity ? describeSession(identity(entry)) : null) === program;
  const address: string = Plain.digestPlainContent([
    "kept-result",
    entry,
    request.key,
    program,
  ]);

  let stored: IAutoMovieCompilerStorage.IStored | null = null;
  // Without the generation that was read nobody knows what a write would replace.
  let isRead: boolean = identity !== undefined;
  if (!identity)
    warn("A result is stored only when the session has an identity.");
  else
    try {
      stored = await storage.read(address);
    } catch (error) {
      isRead = false;
      warn(`The stored result could not be read: ${String(error)}.`);
    }
  if (!isCurrent())
    return stale("The declarations changed while the storage was read.");

  const rows: readonly IArchiveRow[] = stored ? readArchive(stored.bytes, warn) : [];
  const saved: Map<string, IArchiveRow[]> = new Map();
  for (const row of rows) {
    const key: string = archiveKey(row.name, row.version);
    let bucket: IArchiveRow[] | undefined = saved.get(key);
    if (!bucket) {
      bucket = [];
      saved.set(key, bucket);
    }
    bucket.push(row);
  }
  const archive: IArchive = {
    saved,
    asked: new Map(),
    noted: new Map(),
    bases: { stamp: 0, known: new Map() },
    refused: [],
    validated: new WeakSet(),
  };
  const before: IArchive | undefined = store.archive;
  store.archive = archive;
  let made: IAutoMovieResult<Value, Finding, Fallback>;
  try {
    made = request.run();
  } finally {
    store.archive = before;
  }
  for (const reason of archive.refused) warn(reason);
  if (!isCurrent())
    return stale("The declarations changed while the request ran.", made);
  if (!made.success && (made.value === null || made.value === undefined))
    return { ...made, value: null, ...beside(made.warnings) };

  let isRestored: boolean = false;
  let size: number = 0;
  if (archive.asked.size === 0) {
    warn("The result asked the session for nothing that can be stored.");
  } else {
    const askedBuckets: Set<string> = new Set();
    for (const row of archive.asked.values())
      askedBuckets.add(archiveKey(row.name, row.version));
    let survivingCount: number = 0;
    const known: Map<string, Uint8Array> = new Map();
    const encoded: Map<string, Uint8Array> = new Map();
    for (const [bucketKey, bucket] of saved) {
      survivingCount += bucket.length;
      if (!askedBuckets.has(bucketKey)) continue;
      for (let i: number = 0; i < bucket.length; ++i) {
        const row: IArchiveRow = bucket[i]!;
        const key: string = rowKey(row);
        if (!archive.asked.has(key) || known.has(key)) continue;
        if (!archive.validated.has(row)) {
          let expected: Uint8Array | undefined = encoded.get(key);
          if (expected === undefined) {
            expected = Plain.encodePlainContent(archive.asked.get(key)!.answer).bytes;
            encoded.set(key, expected);
          }
          if (!sameBytes(row.answer, expected)) {
            warn(
              `Refused stored answer row "${row.name}" (${row.answer.byteLength} bytes): payload mismatch on warm verification.`,
            );
            --survivingCount;
            continue;
          }
          archive.validated.add(row);
        }
        known.set(key, row.answer);
      }
    }
    isRestored =
      survivingCount === rows.length &&
      known.size === archive.asked.size;
    size = isRestored ? stored!.bytes.length : 0;
    if (!isRestored && isRead) {
      const bytes: Uint8Array = writeArchive(
        [...archive.asked].map(([key, row]) => ({
          ...row,
          answer:
            known.get(key) ??
            encoded.get(key) ??
            Plain.encodePlainContent(row.answer).bytes,
        })),
      );
      const length: number = bytes.length;
      try {
        if (
          await storage.store({ address, expected: stored?.generation ?? null, bytes })
        )
          size = length;
        else warn("Another process wrote the stored result first.");
      } catch (error) {
        warn(`The result could not be stored: ${String(error)}.`);
      }
      if (!isCurrent())
        return stale("The declarations changed while the result was stored.", made);
    }
  }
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

/** Name the program and the machine that compile. Another one may compute another last bit. */
function describeSession(
  identity: IAutoMovieCompilerStorage.IIdentity,
): string {
  return JSON.stringify([
    identity.compilerDigest,
    identity.runtime,
    identity.platform,
    identity.architecture,
  ]);
}

/** Exact byte-for-byte equality between two Uint8Array payloads. */
function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) return false;
  for (let i: number = 0; i < left.byteLength; ++i)
    if (left[i] !== right[i]) return false;
  return true;
}
