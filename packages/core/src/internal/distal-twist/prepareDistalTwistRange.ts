import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreDistalTwistSwivelRange } from "../../kinematics/inverse/AutoMovieCoreDistalTwistSwivelRange";
import { AutoMovieCoreHingedArmSwivel } from "../../kinematics/inverse/AutoMovieCoreHingedArmSwivel";
import { AutoMovieCoreSwivelJointReadings } from "../../kinematics/inverse/AutoMovieCoreSwivelJointReadings";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionDistalTwist } from "../../motion/evaluation/AutoMovieCoreMotionDistalTwist";
import type { IDistalTwistRangeProps } from "./IDistalTwistRangeProps";
import type { IDistalTwistRangeRequest } from "./IDistalTwistRangeRequest";

/**
 * The swivels of one bend branch at which a prepared chain's distally twisting
 * mid segment (a forearm) can take, inside its twist range, the twist a
 * requested effector rotation leaves it (`AutoMovieCoreDistalTwistSwivelRange`), read from
 * the chain's preparation as `solveDistalTwist` reads its equation: the
 * effector's rest-carried abduction and flexion axes and its clinical-zero
 * twist give the two directions of the zero-twist reading, and the request seen
 * from the untwisted mid segment, `K(s) = (W upper(s) Lr lower)^-1 R`, carries
 * the effector's flexion axis. A branch's mid rotation is its hinge turn alone,
 * which is the mid joint's articulation with no twist.
 * Parameter props: The chain's preparation; the mid joint's twist axis (its
 * admitted basis) and that axis's rest frame; the effector's admitted flexion
 * axis and its fixed distal-twist readings (`solveDistalTwist.prepare` under
 * the same rest, basis and frame); the branch's poser; the requested
 * model-frame effector rotation.
 * Returns: A reader of the breakpoints and the admission test, by the branch's
 * poser and the requested rotation; null when the mid joint has
 * no box range of twist to read (no constraint, a swing-twist gate, or an
 * immobile twist).
 */
export function prepareDistalTwistRange(
  props: IDistalTwistRangeProps,
): (
  request: IDistalTwistRangeRequest,
) => AutoMovieCoreDistalTwistSwivelRange.IRange | null {
  const constraint: IAutoMovieJointConstraint | null =
    props.prepared.lowerDomain.constraint;
  if (constraint === null) return (): null => null;
  if (constraint.swingTwist !== undefined && constraint.swingTwist !== null)
    return (): null => null;
  const twist: IAutoMovieAngleRange | null = constraint.twist;
  if (twist === null) return (): null => null;
  const { cosine, sine }: AutoMovieCoreMotionDistalTwist.IZero =
    props.fixed.zero();
  const abduction: IAutoMovieVector3 = props.fixed.abduction();
  const flexion: IAutoMovieVector3 = props.fixed.flexion();
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(props.axis);
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    AutoMovieCoreVector3.scale(abduction, cosine),
    AutoMovieCoreVector3.scale(flexion, sine),
  );
  const ahead: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    AutoMovieCoreVector3.scale(abduction, sine),
    AutoMovieCoreVector3.scale(flexion, cosine),
  );
  const read: (
    carried: (swivel: number) => IAutoMovieVector3,
  ) => AutoMovieCoreDistalTwistSwivelRange.IRange =
    AutoMovieCoreDistalTwistSwivelRange.prepare({
      axis,
      normal,
      ahead,
      range: AutoMovieCoreSwivelJointReadings.rig(twist, props.frame),
    });
  return ({
    posed,
    rotation,
  }: IDistalTwistRangeRequest): AutoMovieCoreDistalTwistSwivelRange.IRange | null => {
    const wanted: IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.normalize(rotation);
    return read((swivel: number): IAutoMovieVector3 => {
      const at: AutoMovieCoreHingedArmSwivel.IPoseResult = posed(swivel);
      return AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.inverse(
            AutoMovieCoreQuaternion.multiply(
              AutoMovieCoreQuaternion.multiply(
                AutoMovieCoreQuaternion.multiply(
                  props.prepared.upper.worldRotation,
                  at.upper,
                ),
                props.prepared.lowerRotation,
              ),
              at.lower,
            ),
          ),
          wanted,
        ),
        props.flexion,
      );
    });
  };
}
