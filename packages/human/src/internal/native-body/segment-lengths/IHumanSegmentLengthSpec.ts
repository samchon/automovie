import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placing,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

/**
 * Injectable skeletal topology and reference-geometry specification for
 * joint-centre segment length scaling and floor standing.
 *
 * Scientific and anatomical basis:
 * - Every segment length is a rigid joint-centre distance in millimetres
 *   derived directly from `chain` and `points` rather than stored literals.
 * - `elbowTurnLocal`: local coordinates of the proximal arm path's shoulder
 *   turn inside the humerus frame, allowing upper-arm length changes to slide
 *   the elbow along the shoulder-turn run without tilting the armscye caliper
 *   frame (`Derived` ray-sphere geometry).
 * - `referenceAnkleHeightMm`: reference vertical height of the ankle centre
 *   over the floor plane (`y = 0`), held invariant by vertical root
 *   translation (`standHumanSkeletonChain`) when leg segment lengths change.
 * - `fingers` and `toes`: anatomical digit names whose distal joints and pad
 *   endpoints scale with phalangeal or foot lengths (`Source`: MakeHuman foot
 *   target coupling for toes).
 */
export interface IHumanSegmentLengthSpec {
  /** Reference parent-first skeletal chain. */
  readonly chain: readonly IAutoMovieHumanSegmentJoint[];
  /** Reference segment-local datum table. */
  readonly points: Readonly<Record<string, IAutoMovieHumanF1Placing.IPlaced>>;
  /** Reference segment-local orientation directions (must include `leg.fan.up`). */
  readonly directions: Readonly<Record<string, IAutoMovieHumanF1Placing.IPlaced>>;
  /** Finger names carrying individual three-bone phalangeal ratios. */
  readonly fingers: readonly string[];
  /** Toe names carried by foot length and breadth spread. */
  readonly toes: readonly string[];
  /** Shoulder path turn datum expressed in the humerus frame, mm. */
  readonly elbowTurnLocal: AutoMovieVector3Tuple;
  /** Reference vertical height of the ankle centre (`foot` origin) over floor, mm. */
  readonly referenceAnkleHeightMm: number;
}
