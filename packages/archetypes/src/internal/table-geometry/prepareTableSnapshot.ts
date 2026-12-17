import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { ITableDraw } from "./ITableDraw";
import type { ITableSnapshot } from "./ITableSnapshot";
import { drawTableArchetype } from "./drawTableArchetype";
import { matchesTableInput } from "./matchesTableInput";
import { tablePlanFor } from "./tablePlanFor";

/** Carry only facts whose complete resolved dependencies still agree. */
export function prepareTableSnapshot(
  fields: ITableDraw["fields"],
  seed: number | undefined,
  prior?: ITableSnapshot,
): AutoMovieArchetype.IAdmission<ITableSnapshot> {
  const result: ReturnType<typeof drawTableArchetype> = drawTableArchetype(
    fields,
    seed,
    prior?.table,
  );
  if (!result.success) return result;
  const table: ITableDraw = result.value;
  const next: ITableSnapshot = { table };
  if (
    prior?.top !== undefined &&
    matchesTableInput("layout", prior.table, table)
  ) {
    next.top = prior.top;
    if (prior.binding !== undefined)
      next.binding = Object.is(prior.table.mass, table.mass)
        ? prior.binding
        : tablePlanFor(next.top).bind({ ...next.top, mass: table.mass }, prior.binding);
  }
  return { success: true, value: next };
}
