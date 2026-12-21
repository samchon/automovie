import type {
  IAutoMovieSweepSection,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import type { ISweepSectionRow } from "./ISweepSectionRow";

/** A sweep surface with its row, frame-writing and point-scaling readers. */
export interface ICompiledSweepSurface extends IAutoMovieSweepSurface {
  prepareRow: (u: number, dense?: boolean) => ISweepSectionRow;
  scalePoint: (
    point: IAutoMovieSweepSection.IPoint,
    scale: number,
  ) => IAutoMovieSweepSection.IPoint;
  writeFrame?: (u: number, out: Float64Array, at: number) => void;
}
