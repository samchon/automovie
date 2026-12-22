import type { IArticulatedBody as internalIArticulatedBody } from "../internal/articulated-body/IArticulatedBody";
import type { IArticulatedBodyProps as internalIArticulatedBodyProps } from "../internal/articulated-body/IArticulatedBodyProps";
import { prepareArticulatedBody as internalPrepareArticulatedBody } from "../internal/articulated-body/prepareArticulatedBody";
import { ConstrainedRow as internalConstrainedRow } from "../internal/constrained-descent/ConstrainedRow";
import type { IConstrainedGroup as internalIConstrainedGroup } from "../internal/constrained-descent/IConstrainedGroup";
import type { IConstrainedOutcome as internalIConstrainedOutcome } from "../internal/constrained-descent/IConstrainedOutcome";
import type { IConstrainedProblem as internalIConstrainedProblem } from "../internal/constrained-descent/IConstrainedProblem";
import { prepareConstrainedDescent as internalPrepareConstrainedDescent } from "../internal/constrained-descent/prepareConstrainedDescent";

/** The least change of a jointed body that meets every declared limit. */
export namespace AutoMovieGeometryBodySolveOperations {
  export type IArticulatedBody = internalIArticulatedBody;
  export type IArticulatedPose = internalIArticulatedBody.IPose;
  export type IArticulatedBodyProps = internalIArticulatedBodyProps;
  export type IConstrainedGroup = internalIConstrainedGroup;
  export type IConstrainedOutcome = internalIConstrainedOutcome;
  export type IConstrainedProblem = internalIConstrainedProblem;
  /** What a row asks: an equality, an upper bound of zero, or a preference. */
  export const ConstrainedRow = internalConstrainedRow;
  /**
   * Prepare a skeleton whose pose is a reference plus a scaled change, with the
   * exact slopes of its points, turns, mass centre and joint ranges.
   */
  export const prepareArticulatedBody = internalPrepareArticulatedBody;
  /**
   * Prepare the least change that meets every row of a block-sparse problem. The
   * outcome tells a solved problem from an infeasible one and from a spent budget.
   */
  export const prepareConstrainedDescent = internalPrepareConstrainedDescent;
}
