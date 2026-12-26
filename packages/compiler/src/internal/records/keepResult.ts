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
  type Failure = IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding<IAutoMovieCompilerKeepRequest.FindingKind>>;
  const { store, identity, entry, segments, look, request, storage }: typeof props = props;
  const tell = (
    kind: IAutoMovieCompilerKeepRequest.FindingKind,
    reason: string,
  ): IAutoMovieCompilerFinding<IAutoMovieCompilerKeepRequest.FindingKind> =>
    finding(kind, segments, [], entry, "Stored bytes of the present declarations", reason,
      kind === "stale" ? "Ask again." : "Check the identity and the storage of the session.");
  const warnings: IAutoMovieCompilerFinding<IAutoMovieCompilerKeepRequest.FindingKind>[] = [];
  const warn = (reason: string): void => {
    warnings.push({ ...tell("storage", reason), severity: "warning" });
  };
  const stale = (reason: string): Failure => ({
    success: false,
    value: null,
    errors: [tell("stale", reason)],
  });

  const base: object | null = look();
  if (base === null) return stale("The session closed or its compiler bundle changed.");
  const program: string | null = identity
    ? describeSession(identity(entry))
    : null;
  const isCurrent = (): boolean =>
    look() === base &&
    (identity ? describeSession(identity(entry)) : null) === program;
  const address: string = Plain.digestPlainContent(["kept-result", entry, request.key, program]);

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

  const rows: readonly IArchiveRow[] = stored ? readArchive(stored.bytes) : [];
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
  };
  const before: IArchive | undefined = store.archive;
  store.archive = archive;
  let made: IAutoMovieResult<Value, Finding, Fallback>;
  try {
    made = request.run();
  } finally {
    store.archive = before;
  }
  if (!made.success && (made.value === null || made.value === undefined))
    return { ...made, value: null };

  const surviving: readonly IArchiveRow[] = [...saved.values()].flat();
  const known: ReadonlySet<string> = new Set(surviving.map(rowKey));
  const isRestored: boolean =
    surviving.length === rows.length &&
    archive.asked.size > 0 &&
    [...archive.asked.keys()].every((key) => known.has(key));
  let size: number = isRestored ? stored!.bytes.length : 0;
  if (archive.asked.size === 0)
    warn("The result asked the session for nothing that can be stored.");
  else if (!isRestored && isRead) {
    const bytes: Uint8Array = writeArchive(
      [...archive.asked.values()].map((row) => ({ ...row, answer: Plain.encodePlainContent(row.answer).bytes })),
    );
    size = bytes.length;
    try {
      if (!(await storage.store({ address, expected: stored?.generation ?? null, bytes })))
        warn("Another process wrote the stored result first.");
    } catch (error) {
      warn(`The result could not be stored: ${String(error)}.`);
    }
    if (!isCurrent())
      return stale("The declarations changed while the result was stored.");
  }
  const kept: Omit<IAutoMovieCompilerKeepRequest.IKept<never>, "value"> = {
    type: isRestored ? "restored" : "rebuilt",
    address,
    size,
  };
  const told: readonly (Finding | (typeof warnings)[number])[] = [
    ...(made.warnings ?? []),
    ...warnings,
  ];
  const beside: { readonly warnings?: typeof told } = told.length > 0
    ? { warnings: told }
    : {};
  return made.success
    ? { success: true, value: { ...kept, value: made.value }, ...beside }
    : { success: false, value: { ...kept, value: made.value! }, errors: made.errors, ...beside };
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
