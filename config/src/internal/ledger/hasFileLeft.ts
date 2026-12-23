import type { IUnitRow } from "./IUnitRow";

/** Whether a selected file has no verdict yet. */
export function hasFileLeft(rows: readonly IUnitRow[]): boolean {
  const files: Map<string, IUnitRow["state"]> = new Map(
    rows
      .filter(({ id }: IUnitRow): boolean => id === undefined)
      .map(({ file, state }: IUnitRow): [string, IUnitRow["state"]] => [file, state]),
  );
  return [...files.values()].includes("not run");
}
