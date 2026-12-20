import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionJointProjection } from "../../motion/chain/AutoMovieGeometryMotionJointProjection";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";

/**
 * Rank a box projector query's admitted candidate pairs and return the
 * nearest-reference winner among those tied with the best dot.
 */
export interface IJointProjectionScorer {
  (
    local: IAutoMovieQuaternion,
    reference: IAutoMovieJointPose,
    pairs: readonly number[],
    clamp: IJointProjectionClamp,
    requested: boolean,
  ): IJointProjectionEvaluation;

  /**
   * Direct zero-allocation entry for native box queries whose reference angles
   * and normalized target scalars are already in registers.
   */
  scoreScalar?(
    localX: number,
    localY: number,
    localZ: number,
    localW: number,
    refBone: AutoMovieHumanoidBone,
    refF: number | null,
    refA: number | null,
    refT: number | null,
    pairs: readonly number[],
    props: Pick<AutoMovieGeometryMotionJointProjection.IProps, "clamp">,
    initialClamp: IJointClamp,
    requested: boolean,
    m00?: number,
    m01?: number,
    m10?: number,
    m11?: number,
    refRig0?: number,
    refRig1?: number,
  ): IJointProjectionEvaluation;
}
