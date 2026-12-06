import type { AutoMovieHumanoidBone, IAutoMovieAngleRange, IAutoMovieJointConstraint, IAutoMovieJointPose, IAutoMoviePreparedJointRotationFrame, IAutoMovieQuaternion, IAutoMovieResolvedJointAngles, IAutoMovieSwingTwistRange } from "@automovie/interface";
import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import { SWING_TWIST_EDGE } from "./SWING_TWIST_EDGE";
import { gatedRange } from "./gatedRange";
import { prepareJointToQuaternion } from "../pose-resolution/prepareJointToQuaternion";
import { prepareDecomposeJointRotation } from "../pose-resolution/prepareDecomposeJointRotation";
import { prepareAbductionRange } from "./prepareAbductionRange";
import { prepareSwingConeBlend } from "./prepareSwingConeBlend";
import type { IJointRecord } from "./IJointRecord";
import { prepareRecord } from "./prepareRecord";
import { prepareClampAxis } from "./prepareClampAxis";
import { nearestNeutral } from "./nearestNeutral";
import { prepareReadSwingTwist } from "../kinematics/swing-twist/prepareReadSwingTwist";
import { prepareSwingTwistOvershoot } from "../kinematics/swing-twist/prepareSwingTwistOvershoot";
import { prepareProjectSwingTwist } from "../kinematics/swing-twist/prepareProjectSwingTwist";

/**
 * Prepare one joint, given as its bone and its range, for the projection of its
 * three clinical angles into that range: the projection `clampJointRom`
 * documents, read from the angles themselves so a writer that has them (a posture's assembly) makes the
 * projected record without first making the record it projects. Null rest
 * stays null, an immobile axis
 * is forced to zero and a swing cap blends toward the box point nearest
 * neutral; a ball joint gated by swing and twist is brought into its range as a
 * rotation and read back in the reading the box prefers, a joint already inside
 * coming back as given.
 * Parameter bone: The joint's bone.
 * Parameter constraint: Its resolved range.
 * Parameter rig: The bone's frame as the caller's rig resolves it; the humanoid
 * tables' when absent.
 * Returns: A reader of a fresh joint record in range, or of the input record
 * where its own angles are the projected ones, from the joint's flexion,
 * abduction and twist, degrees, each null at rest.
 */
export function prepareClampJointRomValues(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint,
  rig?: IAutoMoviePreparedJointRotationFrame,
): (
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
  input?: IAutoMovieJointPose,
) => IAutoMovieJointPose {
  const record: IJointRecord = prepareRecord(bone);
  // A ball joint gated by swing and twist is brought into its range as a
  // rotation (`AutoMovieEngineSwingTwistRange.prepareProject`) and read back in the reading the
  // three-angle box prefers.
  const range: IAutoMoviePreparedJointRotationFrame | undefined = gatedRange(
    bone,
    constraint,
    rig,
  );
  if (range !== undefined) {
    const compose: IJointComposer =
      prepareJointToQuaternion(
        range.axes,
        range.frame,
      );
    const readRotation: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieSwingTwistRange.IReading =
      prepareReadSwingTwist(range);
    const overshoot: (
      q: IAutoMovieQuaternion,
      reading?: IAutoMovieSwingTwistRange.IReading,
    ) => number = prepareSwingTwistOvershoot(
      constraint,
      range,
    );
    const project: (
      q: IAutoMovieQuaternion,
      reading?: IAutoMovieSwingTwistRange.IReading,
    ) => IAutoMovieQuaternion = prepareProjectSwingTwist(
      constraint,
      range,
    );
    const decompose: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieResolvedJointAngles =
      prepareDecomposeJointRotation(
        range.axes,
        range.frame,
        { bone, constraint },
      );
    return (
      flexion: number | null,
      abduction: number | null,
      twist: number | null,
      input?: IAutoMovieJointPose,
    ): IAutoMovieJointPose => {
      const sanitized: IAutoMovieJointPose = record(
        flexion,
        abduction,
        twist,
        input,
      );
      const q: IAutoMovieQuaternion = compose(sanitized);
      // A joint on the range's edge within a rounding error is inside, so a
      // clamped joint clamps to itself. The rotation is read once for both the
      // test and the projection.
      const reading: IAutoMovieSwingTwistRange.IReading = readRotation(q);
      if (overshoot(q, reading) <= SWING_TWIST_EDGE) return sanitized;
      const projected: IAutoMovieQuaternion = project(q, reading);
      const read: IAutoMovieResolvedJointAngles = decompose(projected);
      return {
        bone,
        flexion: read.flexion,
        abduction: read.abduction,
        twist: read.twist,
      };
    };
  }
  const clampFlexion: (angle: number | null) => number | null =
    prepareClampAxis(constraint.flexion);
  const clampTwist: (angle: number | null) => number | null = prepareClampAxis(
    constraint.twist,
  );
  const anchorFlexion: number = nearestNeutral(constraint.flexion);
  const anchorAbduction: number = nearestNeutral(constraint.abduction);
  const abductionAt: (flexion: number | null) => IAutoMovieAngleRange | null =
    prepareAbductionRange(constraint);
  return (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
    input?: IAutoMovieJointPose,
  ): IAutoMovieJointPose => {
    const f: number | null = clampFlexion(flexion);
    // A hip's abduction ceiling rises with its flexion (`abductionRange`).
    const a: number | null = prepareClampAxis(abductionAt(f))(abduction);
    const t: number | null = clampTwist(twist);
    // Ball-joint swing cone: pull a corner pose back onto the cone. The cone is a
    // COUPLING between the two axes, not a per-axis check, so a resting (`null`)
    // axis is not exempt from it. It contributes its actual rotation, 0, exactly
    // as the renderer reads it (`jointToQuaternion`'s `?? 0`). Gating the cone on
    // both axes being non-null let `{flexion:150, abduction:null}` keep an angle
    // its identical twin `{flexion:150, abduction:0}` was clamped out of (#1245).
    if (constraint.swingDeg !== undefined && constraint.swingDeg !== null) {
      const fv: number = f ?? 0;
      const av: number = a ?? 0;
      // Pull toward the box point nearest neutral rather than toward neutral
      // itself: for a box that excludes neutral, shrinking toward the origin
      // leaves the box (#1245). A resting axis anchors at its own rest, 0.
      const anchorF: number = f === null ? 0 : anchorFlexion;
      const anchorA: number = a === null ? 0 : anchorAbduction;
      const blend: number = prepareSwingConeBlend(
        anchorF,
        anchorA,
        constraint.swingDeg,
      )(fv, av);
      return record(
        // A resting axis stays resting: blending 0 toward its own 0 rest is 0.
        f === null ? null : anchorF + (fv - anchorF) * blend,
        a === null ? null : anchorA + (av - anchorA) * blend,
        t,
        input,
      );
    }
    return record(f, a, t, input);
  };
}
