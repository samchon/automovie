import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import type { IReleaseSwing } from "./IReleaseSwing";

export function fittedVelocity(
  reader: Reader,
  swing: IReleaseSwing,
): IAutoMovieResult<Vector, IAutoMovieCompilerFinding, null> {
  const { prop, centre, delivery, time, track } = swing;
  const { performer, action, limb } = track;
  const side = limb === "rightArm" ? "right" : "left";
  const path = [performer, action, prop];
  const grips = reader.custody.filter((row) =>
    row.prop === prop && row.interval.start < time && row.interval.end > delivery);
  const grip = grips[0];
  if (grips.length !== 1 || !grip || grip.interval.start > delivery || grip.interval.end !== time ||
      grip.moving || grip.carrier !== performer || grip.bone !== `${side}Hand` ||
      grip.site !== (side === "right" ? "gripRight" : "gripLeft"))
    return motionFailure("motion.release", "conflict", prop, "one rigid grip until release",
      "The fitted arm no longer carries the prop through the delivery.", path);

  // Read the final combined goal fit, before flight publication. At a knot
  // only the preceding span owns this sample, including its base and grip.
  const at: Reader.IInstant = { filmSecond: time, side: "left" };
  const sample = reader.read(at);
  if (!sample.success) return sample;
  const actor = sample.value.performers.find((item) => item.id === performer);
  const rig = rigsOf(reader)?.get(performer);
  const fit = actor?.limbs.find((item) => item.limb === limb);
  const hand = actor?.bones?.[Index[`${side}Hand`]];
  if (!rig?.skeleton || !hand || !actor?.motion || !fit || fit.action !== action ||
      fit.reach !== "exact" || fit.limits.length || track.regularAt !== time ||
      !(track.start <= delivery && delivery < time && time <= track.end))
    return motionFailure("motion.release", "service", prop, "the regular incoming wrist fit",
      "No unique, unrestricted release fit owns the incoming interval.", path);

  // Invert only on the regular clinical chart. The middle Euler angle is
  // pinned at +/-90 degrees inside Geometry's GIMBAL_COSINE_EPSILON band.
  for (
    const bone of
    [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`] as const
  ) {
    const joint = actor.motion.pose.joints.find((item) => item.bone === bone);
    const axes = rig.skeleton.bones.find((item) => item.bone === bone)?.axes ??
      AutoMovieGeometryHumanoidJointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes;
    const axis = axes.rotationOrder !== "flexion-abduction-twist" && axes.twistPlacement === "distal"
      ? "flexion"
      : "abduction";
    const angle = joint &&
      Rom.prepareToRigAngle(AutoMovieHumanoidRestFrame[bone]?.[axis])(joint[axis]);
    if (
      typeof angle !== "number" ||
      !(Math.abs(Math.cos(angle * Q.DEG2RAD)) >
      Math.sqrt(Number.EPSILON))
    )
      return motionFailure("motion.release", "service", bone, "a regular clinical rotation",
        "A missing or pinned axis cannot establish the incoming velocity.", path);
  }
  const displayed = sampleProp(reader, sample.value, at, prop);
  const tip = Rigid.prepareCompose(actor.root)(Rigid.bone(hand));
  const touch = fit.contacts[0];
  // Use the delivery spline's numerical position check only for the FK
  // residual in metres (Drake a09e1934 common/trajectories/test/
  // piecewise_polynomial_generation_test.cc:469-486).
  const precision: number = 1e-8;
  if (!displayed || !("rotation" in
    displayed) || !touch || fit.contacts.length !== 1 ||
      !(fit.positionErrorMetres <= precision && touch.errorMetres <= precision &&
        V.distance(touch.requested, swing.point) <= precision &&
        V.distance(Rigid.preparePoint(displayed)(centre), touch.actual) <= precision &&
        V.distance(tip.position, fit.actual.position) <= precision &&
        Q.angle(tip.rotation, fit.actual.rotation) <= precision &&
        Q.angle(fit.actual.rotation, fit.requested.rotation) <= precision))
    return motionFailure("motion.release", "reach", prop, "the fitted material frame at release",
      "The final wrist and displayed prop do not preserve the delivery constraint.", path);

  // prepareGoalFits owns this limb exclusively. regularAt requires strict
  // interior reach, a defined pole and an unclamped full-weight solution.
  // These open conditions persist on a left neighbourhood of the last
  // knot. There FK(IK(W)) = W by the two-link triangle (ozz 744eb9d
  // src/animation/runtime/ik_two_bone_job.cc:173-220, test/animation/
  // runtime/ik_two_bone_job_tests.cc:581-692) or the hinge circle
  // (ik-geo a3a1675e matlab/+subproblem/sp_3.m:1-27, +subproblem_setups/
  // sp_3.m:3-32). The root cancels in world-to-local and back, and the
  // regular clinical chart recomposes the same rotations without clamping.
  // With the same rigid wrist-to-centre transform C throughout, the actual
  // centre frame is (D C^-1) C = D there. The two angular shift terms
  // cancel even for an eccentric centre (Drake a09e1934 multibody/math/
  // spatial_velocity.h:73-97 and test/spatial_algebra_test.cc:451-478).
  // Differentiate that local identity, without assuming a polynomial fit
  // over the whole swing or differentiating across a knot.
  return { success: true, value: { ...swing.velocity } };
}
