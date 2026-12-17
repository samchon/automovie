import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieHumanSegmentJoint } from "./IAutoMovieHumanSegmentJoint";

/**
 * One measured skeleton and its landmarks for native bind edits. Lengths are
 * in millimetres. Keep the chain and its local records immutable while the
 * prepared bind is in use.
 */
export interface IAutoMovieHumanSegmentLengthSpec {
  /** Parent before child, with joint offsets in the parent's frame. */
  readonly chain: readonly IAutoMovieHumanSegmentJoint[];

  /** Named local points including axisCrown, footEnd and each finger's distal endpoint. */
  readonly points: Readonly<Record<string, IAutoMovieHumanSegmentLengthSpec.IPlaced>>;

  /** Named local directions including the sole normal leg.fan.up. */
  readonly directions: Readonly<Record<string, IAutoMovieHumanSegmentLengthSpec.IPlaced>>;

  /** Finger names with independently measured phalangeal lengths. */
  readonly fingers: readonly string[];

  /** Toe names whose spacing follows the length and breadth of the foot. */
  readonly toes: readonly string[];

  /** Shoulder path turn in the humerus frame, anchoring the elbow's sliding ray. */
  readonly elbowTurnLocal: AutoMovieVector3Tuple;

  /** Height of the ankle centre above the floor after leg edits. */
  readonly referenceAnkleHeightMm: number;
}

export namespace IAutoMovieHumanSegmentLengthSpec {
  /** Point or direction expressed in the indicated segment frame. */
  export interface IPlaced {
    /** Segment name from the chain. */
    frame: string;
    /** Local point in millimetres or dimensionless direction. */
    local: AutoMovieVector3Tuple;
    /** Optional placement information for a feature crossing a joint. */
    note?: string;
  }
}
