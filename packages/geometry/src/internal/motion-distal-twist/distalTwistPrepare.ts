import type {
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieSolveDistalTwist,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";
import { AutoMovieGeometryJointRomOperations } from "../../operations/AutoMovieGeometryJointRomOperations";

const prepareToRigAngle = AutoMovieGeometryJointRomOperations.prepareToRigAngle;

/** Prepare the effector axes and clinical-zero twist of a fixed base. */
export function distalTwistPrepare(
  props: Pick<
    AutoMovieGeometryMotionDistalTwist.IBody,
    "effectorRest" | "effectorBasis" | "effectorFrame"
  >,
): AutoMovieGeometryMotionDistalTwist.IPrepared {
  const rest: IAutoMovieQuaternion = props.effectorRest;
  const basis: IAutoMovieJointAxes = props.effectorBasis;
  const abduction: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    rest,
    basis.abduction,
  );
  const flexion: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    rest,
    basis.flexion,
  );
  const handed: number =
    AutoMovieGeometryVector3.dot(
      basis.twist,
      AutoMovieGeometryVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const phi: number =
    (handed *
      (prepareToRigAngle(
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
