import type { IAutoMovieQuaternion, IAutoMovieSolveAirborneTakeoff } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareAirborneTakeoffAngles } from "../airborne-motion/prepareAirborneTakeoffAngles";

/**
 * Prepare Yeadon's somersault, tilt and twist angles in radians.
 */
export function airborneTakeoffPrepareAngles(
  frame: IAutoMovieQuaternion,
): (
  q: IAutoMovieQuaternion,
) => IAutoMovieSolveAirborneTakeoff.IAngles {
  return prepareAirborneTakeoffAngles(
    AutoMovieEngineQuaternion.inverse(frame),
  );
}
