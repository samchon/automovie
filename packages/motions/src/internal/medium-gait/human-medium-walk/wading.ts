import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareSum as humanWaterPrepareSum } from "../../aquatic-motion/human-water/prepareSum";
import { prepareHumanWadePace } from "../prepareHumanWadePace";

/**
 * The walking speed share in water of a depth, by the wading law
 * (`prepareHumanWadePace`) on the drag the entry pose meets there.
 */
export function wading(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  ground: number,
  depth: number,
): number {
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  return prepareHumanWadePace(body, bones, ground)(
    AutoMovieEngineVector3.length(
      humanWaterPrepareSum(body, { surface: ground + depth })(bones, {
        x: 0,
        y: 0,
        z: 1,
      }).drag,
    ),
  );
}
