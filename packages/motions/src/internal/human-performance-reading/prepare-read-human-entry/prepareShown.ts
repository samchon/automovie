import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseRig,
} from "@automovie/interface";

import type { IContinued as IPrepareContinueHumanFrameContinued } from "../../frame-composition/prepare-continue-human-frame/IContinued";
import type { Samples as PrepareContinueHumanFrameSamples } from "../../frame-composition/prepare-continue-human-frame/Samples";

/**
 * The state a body leaves an action in, read from its poses as shown, each
 * sample read once, with the overlays that end at the second handing their
 * channels on there.
 */
export function prepareShown(
  action: IAutoMovieMotionHumanComposed["read"],
  posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose,
  step: number,
  rig: IAutoMoviePoseRig,
): (t: number) => IPrepareContinueHumanFrameContinued {
  const far: number = 2 * step;
  const sampled: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareSamplePoseVelocity
  > = AutoMovieEngineMotionSampling.prepareSamplePoseVelocity(
    AutoMovieEngineKinematics.preparePoseJointCodec(rig),
    step,
    "before",
  );
  return (t: number): IPrepareContinueHumanFrameContinued => {
    const instant: IAutoMovieMotionHumanComposed.IShown = action(
      t,
      undefined,
      undefined,
      t,
    );
    const samples: PrepareContinueHumanFrameSamples = [
      posed(instant.posture),
      posed(action(t - step, undefined, undefined, t).posture),
      posed(action(t - far, undefined, undefined, t).posture),
    ];
    return {
      state: sampled(
        (at: number): IAutoMoviePose =>
          at === t ? samples[0] : at === t - step ? samples[1] : samples[2],
        t,
      ),
      samples,
      posture: instant.posture,
    };
  };
}
