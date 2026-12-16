import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { ITableDraw } from "./ITableDraw";
import type { ITableSnapshot } from "./ITableSnapshot";
import { drawTableArchetype } from "./drawTableArchetype";
import { matchesTableInput } from "./matchesTableInput";

/** Carry only facts whose complete resolved dependencies still agree. */
export function prepareTableSnapshot(
  fields: ITableDraw["fields"],
  seed: number | undefined,
  prior?: ITableSnapshot,
): AutoMovieArchetype.IAdmission<ITableSnapshot> {
  const result: ReturnType<typeof drawTableArchetype> = drawTableArchetype(fields, seed, prior?.table);
  if (!result.success) return result;
  const table: ITableDraw = result.value;
  if (prior?.top === undefined || !matchesTableInput("layout", prior.table, table))
    return { success: true, value: { table } };
  const next: ITableSnapshot = { ...prior, table };
  if (next.properties !== undefined && !matchesTableInput("properties", prior.table, table)) delete next.properties;
  return { success: true, value: next };
}
