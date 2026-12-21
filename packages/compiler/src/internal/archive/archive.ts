import type {
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerSelection,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerAdoption, IAutoMovieCompilerStorage } from "../../session";
import { digest } from "../content";
import type { IDatabase } from "../database";
import { finding } from "../diagnostics";
import { type ICollection, type IForest, type IMember, type ISelection, selectChild } from "../inputs";
import type { IMemo, IQuery, IStore } from "../memo";
import { pack } from "./pack";
import { unpack } from "./unpack";

/** Verify a saved input observation against a fresh session forest purely by content. */
function inputDiffers(forest: IForest, read: pack.IInput, selector: ISelection): boolean {
  const group: ICollection | undefined = forest.collections.get(read.collection);
  if (read.mode === "index")
    return digest([...(group?.members.keys() ?? [])]) !== read.digest;
  const node: IMember | undefined = group?.members.get(read.id!);
  if (!read.path.length) return !!node !== (read.digest !== undefined);
  if (!node) return true;
  if (read.path.length === 1 && read.mode === "value")
    return node.fields.get(read.path[0] as string)?.digest !== read.digest;
  let item: unknown = node.data;
  for (const name of read.path) {
    const key: PropertyKey | undefined = selectChild(item, name, selector);
    if (key === -1) return true;
    if (key === undefined) return read.digest !== undefined;
    item = (item as Record<PropertyKey, unknown>)[key];
  }
  return read.mode === "presence" ? read.digest === undefined : digest(item) !== read.digest;
}

function inputKey(entry: pack.IInput): string {
  const idPart: string = entry.id === undefined ? "-" : `${entry.id.length}:${entry.id}`;
  const digestPart: string = entry.digest === undefined ? "-" : `${entry.digest.length}:${entry.digest}`;
  let pathPart: string = "";
  for (let i: number = 0; i < entry.path.length; ++i) {
    const seg = entry.path[i]!;
    if (typeof seg === "string") pathPart += `s${seg.length}:${seg}|`;
    else if (typeof seg === "number") pathPart += `n${seg}|`;
    else pathPart += `o${seg.id.length}:${seg.id}|`;
  }
  return `${entry.collection.length}:${entry.collection}|${idPart}|${entry.mode}|${digestPart}|${entry.path.length}:${pathPart}`;
}

interface IKeyedInput {
  readonly key: string;
  readonly entry: pack.IInput;
}

function collectArchiveEdges(
  store: IStore,
  memos: ReadonlySet<IMemo>,
  inheritedEdges?: ReadonlyMap<string, readonly pack.IInput[]>,
  inheritedInputs?: readonly pack.IInput[],
): { readonly inputs: pack.IInput[]; readonly edges: Map<string, readonly pack.IInput[]> } {
  const memoCache: Map<string, readonly IKeyedInput[]> = new Map();
  function collectForMemo(rootMemo: IMemo): readonly IKeyedInput[] {
    const cached: readonly IKeyedInput[] | undefined = memoCache.get(rootMemo.id);
    if (cached) return cached;
    const seen: Set<string> = new Set();
    const visited: Set<string> = new Set();
    const collected: IKeyedInput[] = [];
    function pushKeyed(item: IKeyedInput): void {
      if (seen.has(item.key)) return;
      seen.add(item.key);
      collected.push(item);
    }
    function walk(memo: IMemo): void {
      if (visited.has(memo.id)) return;
      visited.add(memo.id);
      const sub: readonly IKeyedInput[] | undefined = memoCache.get(memo.id);
      if (sub) {
        for (let i: number = 0; i < sub.length; ++i) pushKeyed(sub[i]!);
        return;
      }
      if (memo.restored) {
        const saved = inheritedEdges?.get(memo.id) ?? inheritedInputs;
        if (saved) for (let i: number = 0; i < saved.length; ++i) {
          const entry = saved[i]!;
          pushKeyed({ key: inputKey(entry), entry });
        }
        return;
      }
      for (let i: number = 0; i < memo.reads.length; ++i) {
        const read = memo.reads[i]!;
        if (read.type === "input") {
          const entry: pack.IInput = {
            collection: read.collection, id: read.id, path: read.path, mode: read.mode, digest: read.digest,
          };
          pushKeyed({ key: inputKey(entry), entry });
        } else {
          const child: IMemo | undefined = store.memos.get(read.id);
          if (child) walk(child);
        }
      }
    }
    walk(rootMemo);
    memoCache.set(rootMemo.id, collected);
    return collected;
  }
  const edges: Map<string, readonly pack.IInput[]> = new Map();
  const seen: Set<string> = new Set();
  const inputs: pack.IInput[] = [];
  for (const memo of memos) {
    const keyed = collectForMemo(memo);
    const perMemo: pack.IInput[] = new Array(keyed.length);
    for (let i: number = 0; i < keyed.length; ++i) {
      const item = keyed[i]!;
      perMemo[i] = item.entry;
      if (seen.has(item.key)) continue;
      seen.add(item.key);
      inputs.push(item.entry);
    }
    edges.set(memo.id, perMemo);
  }
  return { inputs, edges };
}

export async function archive(
  db: IDatabase,
  entry: string,
  identity: AutoMovieCompiler.IProps["identity"],
  target: IAutoMovieCompilerSelection<"skin" | "performance">,
  storage: IAutoMovieCompilerStorage,
  prepare: (selection: IAutoMovieCompilerSelection<"skin" | "performance">) =>
    IAutoMovieResult<unknown, IAutoMovieCompilerMotion.IFinding, unknown>,
): Promise<IAutoMovieResult<IAutoMovieCompilerAdoption, IAutoMovieCompilerMotion.IFinding, null>> {
  const selection: IAutoMovieCompilerSelection<"skin" | "performance"> = structuredClone(target);
  const path: string[] = [selection.target, selection.id];
  const source: IForest | undefined = db.snapshot(entry);
  const initial: string | undefined = identity && source && digest(identity(entry));
  let warnings: readonly IAutoMovieCompilerMotion.IFinding[] | undefined;
  function stale(): boolean {
    return !source || source !== db.snapshot(entry) || !identity || digest(identity(entry)) !== initial;
  }
  function failed(kind: "storage" | "stale", reason: string):
    IAutoMovieResult.IFailure<null, IAutoMovieCompilerMotion.IFinding> {
    return { success: false, value: null, ...(warnings && { warnings }), errors: [finding(kind, path, [], entry,
      "Verified bytes for the current source", reason,
      kind === "stale" ? "Retry against the active source." : "Check the identity provider and archive storage.")] };
  }
  if (!identity) return failed("storage", "Archive reuse requires a compiler identity.");
  if (!source || stale()) return failed("stale", "The compiler session changed.");
  // Key by target slot and compiler identity; verify exact recorded reads on load
  // and restore per-memo input edges so post-restore edits verify incrementally.
  const address: string = digest(["automovie-query-archive/3", entry, selection, initial]);
  let stored: IAutoMovieCompilerStorage.IStored | null;
  try {
    stored = await storage.read(address);
  } catch (error) {
    return failed(stale() ? "stale" : "storage", String(error));
  }
  if (stale()) return failed("stale", "The source changed during the archive read.");
  const unpacked: ReturnType<typeof unpack> = unpack(address, stored);
  const selector: ISelection = {};
  const validArchive: boolean = !!unpacked && unpacked.inputs.every((read) => !inputDiffers(source, read, selector));
  const saved: ReadonlyMap<string, ReturnType<IQuery["execute"]>> | undefined = validArchive ? unpacked!.rows : undefined;
  const savedEdges: ReadonlyMap<string, readonly pack.IInput[]> | undefined = validArchive ? unpacked!.edges : undefined;
  const rows: Map<string, ReturnType<IQuery["execute"]>> = new Map();
  const memos: Set<IMemo> = new Set();
  db.store.capture = { rows, memos };
  db.store.restore = saved;
  db.store.restoreEdges = savedEdges;
  try {
    const result: ReturnType<typeof prepare> = prepare(selection);
    if (!result.success) return { ...result, value: null };
    warnings = result.warnings;
  } finally {
    db.store.capture = undefined;
    db.store.restore = undefined;
    db.store.restoreEdges = undefined;
  }
  if (stale()) return failed("stale", "The active source changed during preparation.");
  if (!rows.size) return failed("storage", "The product has no reusable query data.");
  if (saved && stored && rows.size === saved.size && [...rows.keys()].every((id: string): boolean => saved.has(id)))
    return { success: true, value: { type: "restored", address, size: stored.size }, ...(warnings && { warnings }) };
  const { inputs, edges } = collectArchiveEdges(db.store, memos, unpacked?.edges, unpacked?.inputs);
  const bytes: Uint8Array = pack(address, rows, inputs, edges);
  const size: number = bytes.length;
  let accepted: boolean;
  try {
    accepted = await storage.store({ address, expected: stored?.generation ?? null, bytes });
  } catch (error) {
    return failed(stale() ? "stale" : "storage", String(error));
  }
  if (stale() || !accepted) return failed("stale", "The source or archive generation changed during publication.");
  return { success: true, value: { type: "rebuilt", address, size }, ...(warnings && { warnings }) };
}
