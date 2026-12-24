import type {
  IAutoMovieRigAxis,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingSwing,
} from "@automovie/interface";

/** How a girdle turns with the arm that it carries, and beside it. */
export interface IGirdleLaw {
  /** The turn that goes with the arm, the free one about the same axis, and the one ahead. */
  readonly axes: readonly IAutoMovieRigAxis[];

  /** What the first turn follows. */
  readonly coupling: IAutoMovieRigCouplingSwing;

  /** What the raise that follows and the free one keep together. */
  readonly whole: IAutoMovieRigCouplingSum;
}
