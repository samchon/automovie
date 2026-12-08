import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieMotionSampleSide,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseRig,
} from "@automovie/interface";

import type { IContinued as IPrepareContinueHumanFrameContinued } from "./prepare-continue-human-frame/IContinued";
import { prepareContinueHumanFrameWithCodec } from "./prepareContinueHumanFrameWithCodec";

/**
 * A one-sided shown-pose state: the instant is fitted on its own; its rate
 * samples continue that instant's fits to the tolerance an inertialization of
 * `duration` asks (`AutoMovieEngineMotionSampling.samplePoseVelocityTolerance`).
 *
 * Follows Bollo (Inertialization: High-Performance Animation Transitions in
 * Gears of War, GDC 2018).
 */
export function prepareContinueHumanFrame(
  read: IAutoMovieMotionHumanComposed["leaf"],
  posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose,
  side: AutoMovieMotionSampleSide,
  rig: IAutoMoviePoseRig,
): (t: number, duration: number) => IPrepareContinueHumanFrameContinued {
  return prepareContinueHumanFrameWithCodec(
    read,
    posed,
    side,
    AutoMovieEngineKinematics.preparePoseJointCodec(rig),
  );
}
