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
import { prepareContinueHumanFrame } from "./prepareContinueHumanFrame";

/** Continue a frame with the joint codec already prepared for its rig. */
export function prepareContinueHumanFrameWithCodec(
  read: IAutoMovieMotionHumanComposed["leaf"],
  posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose,
  side: AutoMovieMotionSampleSide,
  codec: IAutoMoviePoseJointCodec.ICodec,
): (t: number, duration: number) => IPrepareContinueHumanFrameContinued {
  return prepareContinueHumanFrame(
    read,
    posed,
    side,
    AutoMovieEngineMotionSampling.prepareSamplePoseVelocity(
      codec,
      HUMAN_SEGMENT_CLOCK_STEP,
      side,
    ),
  );
}
