import type {
  IAutoMovieRigCouplingTable,
  IAutoMovieRigRange,
  IAutoMovieRigRangeBy,
} from "@automovie/interface";

import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";

/** A turn of a joint that comes with another one of its own, beside what is free of it. */
export interface IFigureTurn {
  /** Id of the axis that follows. */
  readonly id: string;

  /** The angle of the joint that leads it. */
  readonly by: ClinicalAxis;

  /** The turn that comes with an angle of the leading axis, degrees. */
  readonly at: (angle: number) => number;

  /** What it covers. */
  readonly range: IAutoMovieRigRange;

  /** A fixed leader fixes the follower without a table. */
  readonly coupling: IAutoMovieRigCouplingTable | null;

  /** What the free turn may be at each value of the other one, so that both keep the whole range. */
  readonly rows: readonly IAutoMovieRigRangeBy.IRow[];
}
