import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePrepareChainConstants,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * How far a posed limb's root has turned its line from where the straightened
 * root would point it, radians: the angle of the aim the closing makes, which
 * scales how fast that aim can turn.
 */
export function measureHumanLimbAim(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  limb: AutoMovieHumanLimb,
): number {
  const chain: IAutoMoviePrepareChainConstants.IConstants = body.chains[limb]!;
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    chain.lowerOffset,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(
        chain.lowerRotation,
        body.poseResolution.joint({
          bone: chain.chain.lower,
          flexion: posture.joints[chain.chain.lower]?.[0] ?? 0,
          abduction: posture.joints[chain.chain.lower]?.[1] ?? 0,
          twist: posture.joints[chain.chain.lower]?.[2] ?? 0,
        }),
      ),
      chain.effectorOffset,
    ),
  );
  const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    body.poseResolution.joint({
      bone: chain.chain.upper,
      flexion: posture.joints[chain.chain.upper]?.[0] ?? 0,
      abduction: posture.joints[chain.chain.upper]?.[1] ?? 0,
      twist: posture.joints[chain.chain.upper]?.[2] ?? 0,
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
}
