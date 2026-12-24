import type {
  IAutoMovieRigCouplingTable,
  IAutoMovieRigRange,
  IAutoMovieRigRangeBy,
} from "@automovie/interface";

/** A turn of a joint that comes with another one of its own, beside what is free of it. */
export interface IFigureTurn {
  /** Id of the axis that follows. */
  readonly id: string;

  /** What it covers. */
  readonly range: IAutoMovieRigRange;

  /** What it follows. */
  readonly coupling: IAutoMovieRigCouplingTable;

  /** What the free turn may be at each value of the other one, so that both keep the whole range. */
  readonly rows: readonly IAutoMovieRigRangeBy.IRow[];
}
