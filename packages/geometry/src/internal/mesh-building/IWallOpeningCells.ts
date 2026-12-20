import type { IWallOpeningBounds } from "./IWallOpeningBounds";

/** Canonical opening bounds on the shared mesh weld lattice, in cells. */
export interface IWallOpeningCells {
  readonly opening: IWallOpeningBounds;
  readonly x: number;
  readonly y: number;
  readonly maxX: number;
  readonly maxY: number;
}
