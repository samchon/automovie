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
import type { IForest } from "../inputs";
import type { IQuery } from "../memo";
import { pack } from "./pack";
import { unpack } from "./unpack";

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
  const address: string = digest([
    "automovie-query-archive/1", entry, selection, initial,
    [...source.roots.values()].map((root) => [...root.node.fields].map(([name, field]) => [name, field.digest])),
  ]);
  let stored: IAutoMovieCompilerStorage.IStored | null;
  try {
    stored = await storage.read(address);
  } catch (error) {
    return failed(stale() ? "stale" : "storage", String(error));
  }
  if (stale()) return failed("stale", "The source changed during the archive read.");
  const saved: ReturnType<typeof unpack> = unpack(address, stored);
  const rows: Map<string, ReturnType<IQuery["execute"]>> = new Map();
  db.store.capture = rows;
  db.store.restore = saved;
  try {
    const result: ReturnType<typeof prepare> = prepare(selection);
    if (!result.success) return { ...result, value: null };
    warnings = result.warnings;
  } finally {
    db.store.capture = undefined;
    db.store.restore = undefined;
  }
  if (stale()) return failed("stale", "The active source changed during preparation.");
  if (!rows.size) return failed("storage", "The product has no reusable query data.");
  if (saved && stored && rows.size === saved.size && [...rows.keys()].every((id: string): boolean => saved.has(id)))
    return { success: true, value: { type: "restored", address, size: stored.size }, ...(warnings && { warnings }) };
  const bytes: Uint8Array = pack(address, rows);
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
