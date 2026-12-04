import { type AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import {
  prepareReadPreparedRotation,
} from "../../perform/internal/prepareReadPreparedRotation";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { prepareHumanJointTrack } from "../../compose/prepared/prepareHumanJointTrack";

/** Extend the toes by the swing's heel rise about the toe joint. */
export function prepareRangedShuffleToes(
  context: IAutoMovieMotionHumanActionContext,
  nominal: IAutoMovieMotionHumanPreparedLimb,
  ranged: IAutoMovieMotionHumanPreparedLimb,
): IAutoMovieMotionHumanPreparedJoint {
  const bone = ranged.limb === "leftLeg" ? "leftToes" : "rightToes";
  const [flexion, abduction, twist] = context.entry.posture.joints[bone] ?? [0, 0, 0];
  const flat: ReturnType<typeof prepareReadPreparedRotation> = prepareReadPreparedRotation(
    nominal.rotation,
  );
  const angled: ReturnType<typeof prepareReadPreparedRotation> = prepareReadPreparedRotation(
    ranged.rotation,
  );
  return prepareHumanJointTrack({
    start: ranged.start,
    end: ranged.end,
    bone,
    blend: "replace",
    angles: ranged.rotation.times.map(
      (time: number): AutoMovieEngineMotionKeyCurve.IVectorKey => {
        const extension: number = Math.max(
          0,
          humanFootPitch(flat(time)) - humanFootPitch(angled(time)),
        );
        return {
          type: extension === 0 ? "stop" : "pass",
          time,
          value: { x: flexion + extension, y: abduction, z: twist },
        };
      },
    ),
  });
}
