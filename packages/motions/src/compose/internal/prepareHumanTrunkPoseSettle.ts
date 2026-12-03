import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * A posture with its hips carried over the floor and its root lowered until
 * both planted legs reach their feet: the end of every lean that keeps the
 * feet where they are.
 * Parameter body: The body.
 * Returns: The reader of the posture with the travelled and lowered root, its
 * legs as given, from the leaned posture, the hips' travel in the performer's
 * floor frame, metres (`x` left, `z` forward; `y` is not read; none when
 * absent), and the leg goals the root is lowered against (the posture's own
 * when absent).
 */
export function prepareHumanTrunkPoseSettle(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  shift?: IAutoMovieVector3,
  legs?: Pick<IAutoMovieMotionHumanPosture["limbs"], "leftLeg" | "rightLeg">,
) => IAutoMovieMotionHumanPosture {
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  return (
    posture: IAutoMovieMotionHumanPosture,
    shift?: IAutoMovieVector3,
    legs?: Pick<IAutoMovieMotionHumanPosture["limbs"], "leftLeg" | "rightLeg">,
  ): IAutoMovieMotionHumanPosture => {
    const travel: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: posture.yaw,
    })({ ...(shift ?? { x: 0, y: 0, z: 0 }), y: 0 });
    const moved: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: AutoMovieEngineVector3.add(posture.root, travel),
    };
    const lowered: IAutoMovieMotionHumanPosture = lower({
      ...moved,
      limbs: { ...moved.limbs, ...legs },
    });
    return { ...moved, root: lowered.root };
  };
}
