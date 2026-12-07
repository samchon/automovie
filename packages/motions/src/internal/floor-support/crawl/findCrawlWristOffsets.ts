import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReach as humanHandPrepareReach } from "../../hand-placement/human-hand/prepareReach";
import {
  prepareHumanFrameLocal,
} from "../../reference-frames/prepareHumanFrameLocal";

/**
 * Each wrist over its flat palm on the floor, in the floor frame of the
 * heading from the palm.
 * Parameter body: The body.
 * Parameter standing: The standing posture the crawl starts from.
 * Parameter forward: The heading's unit vector.
 * Returns: Each wrist from its palm, metres in the heading's frame.
 */
export function findCrawlWristOffsets(
  body: IAutoMovieMotionHumanBody,
  standing: IAutoMovieMotionHumanPosture,
  forward: IAutoMovieVector3,
): Record<AutoMovieHumanSide, IAutoMovieVector3> {
  const local = prepareHumanFrameLocal({
    origin: { x: 0, y: 0, z: 0 },
    yaw: standing.yaw,
  });
  function wrist(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return local(
      humanHandPrepareReach(body, side, "palm", "flat")({
        point: { x: 0, y: 0, z: 0 },
        normal: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize({ x: 0, y: 1, z: 0 }),
          -1,
        ),
        forward,
      }).point,
    );
  }
  return { left: wrist("left"), right: wrist("right") };
}
