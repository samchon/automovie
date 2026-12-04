import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import {
  prepareAssembleHumanPosture,
} from "../../posture/internal/prepareAssembleHumanPosture";

/*
 * The trunk an arm chain stands on: the posture's root and heading, and the
 * joints it sets resolved as the arm's fit resolves them (`resolveHumanPosture`
 * with no limb goal), so the shoulder the search reads and the trunk it clears
 * are the fitted posture's. A posture that sets no joints stands the trunk at
 * the rig's rest.
 */
export function prepareHumanBendChainTrunkPose(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanBend.ISolve["posture"]) => IAutoMoviePose {
  const skeleton: string = body.skeleton.id;
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanBend.ISolve["posture"],
  ): IAutoMoviePose => {
    const pitch: number = posture.pitch ?? 0;
    const roll: number = posture.roll ?? 0;
    if (posture.joints !== undefined)
      return assemble({
        root: { ...posture.root },
        yaw: posture.yaw,
        pitch,
        roll,
        joints: posture.joints,
        limbs: {},
      }).pose;
    return {
      skeleton,
      root: AutoMovieEngineTransform.of(
        { ...posture.root },
        humanPostureHeading({ yaw: posture.yaw, pitch, roll }),
      ),
      joints: [],
    };
  };
}
