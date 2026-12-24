import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import { rigsOf } from "../performance/retainedRigs";
import { bindPowerDigits } from "./bindPowerDigits";
import { curlPowerDigit } from "./curlPowerDigit";

export const powerGrip: Motion["audit"]["powerGrip"] = (reader, request) => {
  const { subject, side, centre, approach, axis, radius, width, step } = request;
  const errors: IAutoMovieCompilerFinding[] = [];
  function positive(key: "radius" | "width" | "step"): void {
    const value: number = request[key];
    if (value > 0) return;
    errors.push(
      motionFinding(
        "motion.powerGrip",
        "range",
        [key],
        key,
        "a positive " + key,
        "The sphere or closure is outside its domain.",
        "Provide a positive " + key + ".",
      ),
    );
  }
  positive("radius");
  // Drake a09e1934 math/rotation_matrix.h:743-760,965-968 and
  // math/test/rotation_matrix_test.cc:159-177. Check both rows of the grasp frame.
  const tolerance: number = 128 * Number.EPSILON;
  if (Math.abs(V.dot(approach, approach) - 1) <= tolerance) {
    // Unit approach vector.
  } else errors.push(motionFinding("motion.powerGrip", "range", ["approach"], subject, "a unit approach",
    "The approach is not a unit vector.", "Supply the unit palm normal into the sphere."));
  if (
    Math.abs(V.dot(axis, axis) - 1) <= tolerance &&
    Math.abs(V.dot(approach, axis)) <= tolerance
  ) {
    // Perpendicular unit axis.
  } else errors.push(motionFinding("motion.powerGrip", "range", ["axis"], subject, "a perpendicular unit axis",
    "The wrapped axis cannot orient the palm.", "Supply the transverse direction toward the thumb."));
  positive("width");
  positive("step");

  const rig = rigsOf(reader)?.get(subject);
  const geometry = rig?.geometry ?? rig?.segments ?? rig?.profile;
  const name = side === "left" ? "palmLeft" : "palmRight";
  const palm = rig?.sites.get(name);
  const hand: Bone = `${side}Hand`;
  if (
    !rig?.human ||
    !rig.skeleton ||
    !rig.resolve ||
    !geometry ||
    palm?.bone !== hand
  ) {
    errors.unshift(
      motionFinding(
        "motion.powerGrip",
        "reference",
        ["subject"],
        subject,
        `a retained Human rig with shapes and ${name}`,
        "The requested hand is unavailable.",
        "Retain the subject's measured palm, digit geometry and pose reader.",
      ),
    );
    return { success: false, value: null, errors };
  }
  const bound = bindPowerDigits(rig.skeleton, geometry.segments, side);
  if (!bound.success) return { ...bound, errors: [...bound.errors, ...errors] };
  if (errors.length) return { success: false, value: null, errors };

  // The palm site's +Y points inward to the object and +Z along the fingers.
  // In AutoMovieHumanoidRestFrame, the thumb lies toward +Z of the body
  // on both sides. That is local +X on the left palm and -X on the right.
  const position = V.addScaled(centre, approach, -width / 2);
  const { rotation } = Transform.facing(
    position,
    approach,
    side === "left" ? axis : V.scale(axis, -1),
  );
  const wrist: Frame = Rigid.prepareParent(palm.frame)({ position, rotation });
  const placed = Rigid.preparePoint(wrist)(palm.frame.position);
  const standOff: number = V.distance(placed, centre) - radius;
  if (
    !(Math.abs(standOff) < Infinity &&
    V.dot(V.subtract(centre, placed), approach) > 0)
  )
    return motionFailure("motion.powerGrip", "range", subject, "a representable palm offset",
      "The world placement loses the opening along the approach.", ["width"]);

  const identity = Q.identity();
  const distance = Physics.preparePhysicalShapeSegmentDistance({
    kind: "sphere", id: "grip", material: "", radius,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
  })({ position: centre, rotation: identity });
  const closed: Omit<Motion.IPowerDigit, "measuredGap">[] = [];
  for (const [digit, links] of bound.value) {
    const fit = curlPowerDigit(rig.skeleton.id, links, wrist, distance, step);
    if (!fit) return motionFailure("motion.powerGrip", "range", digit,
      "representable contact readings and admitted joint angles",
      "The flexion scan could not resolve an admissible pose.", ["subject", digit]);
    closed.push({ digit, ...fit });
  }

  // Resolve the published angles together on the original skeleton. Bring
  // the sphere into that pose through the wrist and query each intact capsule
  // against the centre, independently of the solver's world core endpoints.
  const posed = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: closed.flatMap(({ joints }) => joints),
  });
  const rest = posed[Index[hand]];
  if (!rest) return motionFailure("motion.powerGrip", "reference", hand,
    "a resolved wrist", "The full pose omits the fitted hand.", ["subject"]);
  const point = Rigid.preparePoint(Rigid.bone(rest))(
    Rigid.prepareLocalPoint(wrist)(centre),
  );
  const digits: Motion.IPowerDigit[] = [];
  for (const fit of closed) {
    let measuredGap: number = Infinity;
    for (const { record, capsule } of bound.value.get(fit.digit)!) {
      const bone = posed[Index[record.bone]];
      if (!bone) return motionFailure("motion.powerGrip", "reference", record.bone,
        "a posed phalanx", "The full pose omits a fitted segment.", ["subject", record.bone]);
      const read = Physics.preparePhysicalShapeSegmentDistance(capsule)(
        Rigid.bone(bone),
      );
      measuredGap = Math.min(measuredGap, read(point, point) - radius);
    }
    if (!(Math.abs(measuredGap) <
      Infinity)) return motionFailure("motion.powerGrip", "range", fit.digit,
      "a representable capsule gap", "The fitted clearance is outside the distance range.", ["subject", fit.digit]);
    digits.push({ ...fit, measuredGap });
  }
  return { success: true, value: { wrist, standOff, digits } };
};
