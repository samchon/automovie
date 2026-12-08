import { type AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { humanFootPitch } from "../foot-support/humanFootPitch";
import {
  prepareReadPreparedRotation,
} from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { ZERO_TUPLE } from "../reference-frames/ZERO_TUPLE";

/** Extend the toes by the swing's heel rise about the toe joint. */
export function prepareRangedShuffleToes(
  context: IAutoMovieMotionHumanActionContext,
  nominal: IAutoMovieMotionHumanPreparedLimb,
  ranged: IAutoMovieMotionHumanPreparedLimb,
): IAutoMovieMotionHumanPreparedJoint {
  const bone: "leftToes" | "rightToes" = ranged.limb === "leftLeg"
    ? "leftToes"
    : "rightToes";
  const [flexion, abduction, twist] = context.entry.posture.joints[bone] ?? ZERO_TUPLE;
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
