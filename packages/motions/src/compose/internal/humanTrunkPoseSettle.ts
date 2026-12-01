import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * A posture with its hips carried over the floor and its root lowered until
 * both planted legs reach their feet: the end of every lean that keeps the
 * feet where they are.
 * Parameter body: The body.
 * Parameter posture: The leaned posture.
 * Parameter shift: The hips' travel in the performer's floor frame, metres
 * (`x` left, `z` forward; `y` is not read); none when absent.
 * Parameter legs: The leg goals the root is lowered against; the posture's own
 * when absent.
 * Parameter resolution: Optional exact FK source borrowed only during this
 * synchronous write.
 * Returns: The posture with the travelled and lowered root; its legs as given.
 */
export function humanTrunkPoseSettle(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  shift?: IAutoMovieVector3,
  legs?: Pick<IAutoMovieMotionHumanPosture["limbs"], "leftLeg" | "rightLeg">,
  resolution?: IAutoMoviePoseResolution.ISource,
): IAutoMovieMotionHumanPosture {
  const travel: IAutoMovieVector3 = humanFramePoint(
    { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
    { ...(shift ?? { x: 0, y: 0, z: 0 }), y: 0 },
  );
  const moved: IAutoMovieMotionHumanPosture = {
    ...posture,
    root: AutoMovieEngineVector3.add(posture.root, travel),
  };
  const lowered: IAutoMovieMotionHumanPosture = lowerHumanPosture(
    body,
    { ...moved, limbs: { ...moved.limbs, ...legs } },
    undefined,
    resolution,
  );
  return { ...moved, root: lowered.root };
}
