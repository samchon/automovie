import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieMotionSampleSide,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseJointCodec,
} from "@automovie/interface";

import { STEP as HUMAN_SEGMENT_CLOCK_STEP } from "../action-placement/human-segment-clock/STEP";
import type { IContinued as IPrepareContinueHumanFrameContinued } from "./prepare-continue-human-frame/IContinued";
import type { Samples as PrepareContinueHumanFrameSamples } from "./prepare-continue-human-frame/Samples";

/** Continue a frame with the joint codec already prepared for its rig. */
export function prepareContinueHumanFrameWithCodec(
  read: IAutoMovieMotionHumanComposed["leaf"],
  posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose,
  side: AutoMovieMotionSampleSide,
  codec: IAutoMoviePoseJointCodec.ICodec,
): (t: number, duration: number) => IPrepareContinueHumanFrameContinued {
  const step: number = HUMAN_SEGMENT_CLOCK_STEP;
  const way: number = side === "before" ? -1 : 1;
  const near: number = way * step;
  const far: number = way * 2 * step;
  const sampled: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareSamplePoseVelocity
  > = AutoMovieEngineMotionSampling.prepareSamplePoseVelocity(
    codec,
    step,
    side,
  );
  return (
    t: number,
    duration: number,
  ): IPrepareContinueHumanFrameContinued => {
    const instant: IAutoMovieMotionHumanComposed.IShown = read(t);
    const continued: IAutoMovieMotionHumanComposed.INear = {
      fits: instant.fits,
      tolerance: AutoMovieEngineMotionSampling.samplePoseVelocityTolerance(
        step,
        duration,
      ),
    };
    const shown: IAutoMoviePose = posed(instant.posture);
    const samples: PrepareContinueHumanFrameSamples = [
      posed(read(t, continued).posture),
      posed(read(t + near, continued).posture),
      posed(read(t + far, continued).posture),
    ];
    return {
      state: sampled(
        (): IAutoMoviePose => shown,
        t,
        (at: number): IAutoMoviePose =>
          at === t ? samples[0] : at === t + near ? samples[1] : samples[2],
      ),
      samples,
      posture: instant.posture,
    };
  };
}
