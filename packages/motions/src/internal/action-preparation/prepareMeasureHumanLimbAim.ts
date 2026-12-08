import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePrepareChainConstants,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * How far a posed limb's root has turned its line from where the straightened
 * root would point it, radians: the angle of the aim the closing makes, which
 * scales how fast that aim can turn.
 */
export function prepareMeasureHumanLimbAim(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const chain: IAutoMoviePrepareChainConstants.IConstants = body.chains[limb]!;
  const upper: AutoMovieHumanoidBone = chain.chain.upper;
  const lower: AutoMovieHumanoidBone = chain.chain.lower;
  return (posture: IAutoMovieMotionHumanPosture): number => {
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      chain.lowerOffset,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          chain.lowerRotation,
          body.poseResolution.joint({
            bone: lower,
            flexion: posture.joints[lower]?.[0] ?? 0,
            abduction: posture.joints[lower]?.[1] ?? 0,
            twist: posture.joints[lower]?.[2] ?? 0,
          }),
        ),
        chain.effectorOffset,
      ),
    );
    const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      body.poseResolution.joint({
        bone: upper,
        flexion: posture.joints[upper]?.[0] ?? 0,
        abduction: posture.joints[upper]?.[1] ?? 0,
        twist: posture.joints[upper]?.[2] ?? 0,
      }),
      line,
    );
    return Math.acos(
      Math.min(
        1,
        Math.max(
          -1,
          AutoMovieEngineVector3.dot(line, turned) /
            (AutoMovieEngineVector3.length(line) *
              AutoMovieEngineVector3.length(turned)),
        ),
      ),
    );
  };
}
