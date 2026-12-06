import type { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * One side of the walk: the keys of its limb and joints, its sign on the body's
 * lateral axis and the offsets of its hip and shoulder from the pelvis, the
 * plants of its foot and, in a medium, how far through its swing the foot is.
 */
export interface ISide {
  /** Its leg's key. */
  leg: `${AutoMovieHumanSide}Leg`;

  /** Its arm's key. */
  arm: `${AutoMovieHumanSide}Arm`;

  /** Its upper arm's bone. */
  upperArm: `${AutoMovieHumanSide}UpperArm`;

  /** Its sign on the body's lateral axis. */
  sign: 1 | -1;

  /** Its hip's offset from the pelvis, metres. */
  hipOffset: number;

  /** Its shoulder's offset from the pelvis, metres. */
  out: number;

  /** The plant of its foot at a ratio of the walk, if any. */
  planted: (
    ratio: number,
  ) => AutoMovieEngineKeyframeSearch.IInterval | undefined;

  /** How far a ratio is from the nearest edge of its foot's plants. */
  edge: (ratio: number) => number;

  /** How far through its swing its foot is, in a medium. */
  swing: ((ratio: number) => number) | undefined;
}
