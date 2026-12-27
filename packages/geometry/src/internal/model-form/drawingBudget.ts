import { CREATE_CONSTRUCTION_PROFILE_GRID_CELLS } from "../construction-profile/CREATE_CONSTRUCTION_PROFILE_GRID_CELLS";

/** Refuse a drawing of more cells than one may have, before any of them is made. */
export function drawingBudget(work: number): void {
  if (work <= CREATE_CONSTRUCTION_PROFILE_GRID_CELLS && work >= 0) return;
  throw new RangeError(
    `Drawing work budget exceeded (${work} cells, maximum ${CREATE_CONSTRUCTION_PROFILE_GRID_CELLS}).`,
  );
}
