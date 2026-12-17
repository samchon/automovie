import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type { IHumanCapsuleBindJoint } from "./IHumanCapsuleBindJoint";

/**
 * Injectable inputs for bilateral capsule-contest linear-blend skinning.
 */
export interface IHumanCapsuleBindInput {
  /** Resolved build-pose segment frames in figure coordinates. */
  readonly frames: IAutoMovieHumanF1Placement.IFrames;
  /** Parent-first skeletal chain supplying parent links for each bound joint. */
  readonly chain: readonly IAutoMovieHumanSegmentJoint[];
  /** Maps a datum name (without mirror suffix) to figure-world coordinates, mm. */
  readonly pointAt: (name: string) => AutoMovieVector3Tuple;
  /** Returns each bound joint's target rotation on its parent frame (`SO(3)`). */
  readonly target: (name: string) => AutoMovieMatrix3Tuple;
  /** Realized skin mesh in metres (`z >= 0` is the stored bilateral side). */
  readonly mesh: Pick<
    IAutoMovieConstructionRealization.IMesh,
    "positions" | "coordinates" | "owners"
  >;
  /** Bound joints ordered child before parent. */
  readonly joints: readonly IHumanCapsuleBindJoint[];
}
