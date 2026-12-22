import type { IArticulatedBody as internalIArticulatedBody } from "../internal/articulated-body/IArticulatedBody";
import type { IArticulatedBodyProps as internalIArticulatedBodyProps } from "../internal/articulated-body/IArticulatedBodyProps";
import { prepareArticulatedBody as internalPrepareArticulatedBody } from "../internal/articulated-body/prepareArticulatedBody";
import { ConstrainedRow as internalConstrainedRow } from "../internal/constrained-descent/ConstrainedRow";
import { FEASIBLE as internalFEASIBLE } from "../internal/constrained-descent/FEASIBLE";
import type { IConstrainedGroup as internalIConstrainedGroup } from "../internal/constrained-descent/IConstrainedGroup";
import type { IConstrainedOutcome as internalIConstrainedOutcome } from "../internal/constrained-descent/IConstrainedOutcome";
import type { IConstrainedPart as internalIConstrainedPart } from "../internal/constrained-descent/IConstrainedPart";
import type { IConstrainedProblem as internalIConstrainedProblem } from "../internal/constrained-descent/IConstrainedProblem";
import type { IConstrainedStart as internalIConstrainedStart } from "../internal/constrained-descent/IConstrainedStart";
import { PENALTIES as internalPENALTIES } from "../internal/constrained-descent/PENALTIES";
import { prepareConstrainedDescent as internalPrepareConstrainedDescent } from "../internal/constrained-descent/prepareConstrainedDescent";

/** The least change of a jointed body that meets every declared limit. */
export namespace AutoMovieGeometryBodySolveOperations {
  export type IArticulatedBody = internalIArticulatedBody;
  export type IArticulatedPose = internalIArticulatedBody.IPose;
  export type IArticulatedBodyProps = internalIArticulatedBodyProps;
  export type IConstrainedGroup = internalIConstrainedGroup;
  export type IConstrainedOutcome = internalIConstrainedOutcome;
  export type IConstrainedPart = internalIConstrainedPart;
  export type IConstrainedProblem = internalIConstrainedProblem;
  export type IConstrainedStart = internalIConstrainedStart;
  /** What a descent found for one group, from which a later one may begin. */
  export type IConstrainedHeld = internalIConstrainedStart.IHeld;
  /** What a row asks: an equality, an upper bound of zero, or a preference. */
  export const ConstrainedRow = internalConstrainedRow;
  /** The largest row value that a descent counts as met, in row scales. */
  export const FEASIBLE = internalFEASIBLE;
  /** The penalties that a group of rows may go through in one descent, increasing. */
  export const PENALTIES = internalPENALTIES;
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
