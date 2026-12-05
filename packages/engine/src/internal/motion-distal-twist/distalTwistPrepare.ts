import type { IAutoMovieQuaternion, IAutoMovieJointAxes, IAutoMovieVector3, IAutoMovieSolveDistalTwist } from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

import type { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";

/** Prepare the effector axes and clinical-zero twist of a fixed base. */
export function distalTwistPrepare(
  props: Pick<
    AutoMovieEngineMotionDistalTwist.IBody,
    "effectorRest" | "effectorBasis" | "effectorFrame"
  >,
): AutoMovieEngineMotionDistalTwist.IPrepared {
  const rest: IAutoMovieQuaternion = props.effectorRest;
  const basis: IAutoMovieJointAxes = props.effectorBasis;
  const abduction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rest,
    basis.abduction,
  );
  const flexion: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rest,
    basis.flexion,
  );
  const handed: number =
    AutoMovieEngineVector3.dot(
      basis.twist,
      AutoMovieEngineVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const phi: number =
    (handed *
      (AutoMovieEngineKinematics.prepareToRigAngle(
        props.effectorFrame?.twist,
      )(0) ?? 0) *
      Math.PI) /
    180;
  const zero: IAutoMovieSolveDistalTwist.IZero = {
    cosine: Math.cos(phi),
    sine: Math.sin(phi),
  };
  return {
    abduction: (): IAutoMovieVector3 => abduction,
    flexion: (): IAutoMovieVector3 => flexion,
    zero: (): IAutoMovieSolveDistalTwist.IZero => zero,
  };
}
