import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type {
  prepareBlendHumanJointBetween,
} from "../../../joint-interpolation/prepareBlendHumanJointBetween";

/**
 * An arm joint and its fixed-endpoint reader, one of six owned by one
 * descent plan.
 */
export interface IArmJoint {
  bone: AutoMovieHumanoidBone;
  read: ReturnType<ReturnType<typeof prepareBlendHumanJointBetween>>;
}
