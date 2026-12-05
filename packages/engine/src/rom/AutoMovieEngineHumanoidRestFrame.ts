import type {
  AutoMovieHumanoidBone,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { HUMANOID_REST_FRAMES } from "../internal/humanoid-rom/HUMANOID_REST_FRAMES";

/**
 * Rest frames giving both sides of the T-pose humanoid one convention.
 *
 * Each clinical value then means the same anatomical motion on the left and the
 * right.
 */
export const AutoMovieEngineHumanoidRestFrame: Partial<
  Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
> = HUMANOID_REST_FRAMES;
