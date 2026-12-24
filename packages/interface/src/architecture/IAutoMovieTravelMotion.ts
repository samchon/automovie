import type { IAutoMovieTravelMotionPrismatic } from "./IAutoMovieTravelMotionPrismatic";
import type { IAutoMovieTravelMotionRevolute } from "./IAutoMovieTravelMotionRevolute";

/**
 * The single degree of freedom one moving member travels on.
 *
 * Door leaves and lift cars share this record because their arithmetic is the
 * same: the value a named operating state gives is a displacement from the
 * element's own rest pose, and the engine composes it after that pose so it
 * rides down the element hierarchy. Rest is the value `0`, so every range
 * contains it.
 *
 * @todo Waits for the engine's one joint family with couplings between
 *   coordinates. Then those joints replace this type, and a named state is a
 *   set of joint values.
 */
export type IAutoMovieTravelMotion =
  | IAutoMovieTravelMotionRevolute
  | IAutoMovieTravelMotionPrismatic;
