import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieCurlChainUntilContact } from "@automovie/interface";
import assert from "node:assert/strict";

import { preparePoseBones } from "../internal/body-kinematics/preparePoseBones";
import { prepareCloseHumanGrip } from "../internal/grasp-target/prepareCloseHumanGrip";
import { prepareHumanGraspHand } from "../internal/grasp-target/prepareHumanGraspHand";
import { WIDENED } from "../internal/pickup/pick-up-grasp/WIDENED";
import { prepareHumanGripBones } from "../internal/pickup/prepareHumanGripBones";
import { AutoMovieMotionHumanBody } from "../primitives/human/body/AutoMovieMotionHumanBody";
import { f1 } from "./population/human-parameters/internal/f1";
import { m2 } from "./population/human-parameters/internal/m2";

/** Inspect the reference hands on a regulation baseball, before and after widening. */
const radius = 0.0368;
const centre = { x: 0.22, y: radius, z: 5.8 };
const rotation = AutoMovieCoreQuaternion.identity();
const ball: IAutoMovieCurlChainUntilContact.ICollider = {
  shape: {
    id: "ball", kind: "sphere", material: "leather", radius,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation },
  },
  frame: { position: centre, rotation },
};
const contact = 0.1 * AutoMovieCoreRomTolerance * Math.PI / 180;
const digits = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;
for (const [name, params, mass] of [["f1", f1, 60], ["m2", m2, 85]] as const) {
  const rig = AutoMovieHumanCanonicalBody.prepare(params, { id: `${name}-ball`, mass });
  const body = AutoMovieMotionHumanBody.create(rig.skeleton, rig.profile);
  const hand = prepareHumanGraspHand(body, "right", "flat");
  const close = prepareCloseHumanGrip(body, "right", "power");
  const bones = prepareHumanGripBones("right");
  const read = preparePoseBones(body, ["rightHand", ...digits.flatMap(bones)]);
  function inspect(width: number) {
    const wrist = hand({ point: centre, approach: { x: 0, y: -1, z: 0 }, axis: { x: 1, y: 0, z: 0 }, width });
    const { joints, gaps } = close(wrist, [ball]);
    const posed = read({
      skeleton: body.skeleton.id, root: null,
      joints: digits.flatMap(bones).map((bone) => {
        const [flexion, abduction, twist] = joints[bone]!;
        return { bone, flexion, abduction, twist };
      }),
    });
    const rest = posed[AutoMovieCoreBoneIndex.rightHand]!;
    const point = AutoMovieCoreVector3.add(rest.worldPosition, AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.multiply(rest.worldRotation, AutoMovieCoreQuaternion.inverse(wrist.rotation)),
      AutoMovieCoreVector3.subtract(centre, wrist.point),
    ));
    for (const digit of digits) {
      const distance = Math.min(...bones(digit).map((bone) => {
        const part = posed[AutoMovieCoreBoneIndex[bone]]!;
        const capsule = body.profile.segments.find((s) => s.bone === bone)!.shapes.find((s) => s.kind === "capsule")!;
        return AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(capsule)({
          position: part.worldPosition, rotation: part.worldRotation,
        })(point, point) - radius;
      }));
      assert.ok(Math.abs(distance - gaps[digit]!) < 1e-9, `${name} ${digit} gap`);
      if (distance > contact)
        for (const bone of bones(digit)) {
          const range = AutoMovieCoreKinematics.getConstraint(
            bone, body.bones[AutoMovieCoreBoneIndex[bone]]?.constraint ?? null,
          )!.flexion!;
          assert.ok(joints[bone]![0] >= range.max - AutoMovieCoreRomTolerance, `${name} ${bone} stopped short`);
        }
      else assert.ok(distance >= 0, `${name} ${digit} entered the ball`);
    }
    return { wrist, joints, gaps };
  }
  const near = inspect(2 * radius);
  const far = inspect(2 * radius + WIDENED);
  const back = AutoMovieCoreVector3.subtract(far.wrist.point, near.wrist.point);
  assert.ok(back.y > 0 && Math.abs(AutoMovieCoreVector3.length(back) - back.y) < 1e-9);
  for (const digit of digits) {
    if (near.gaps[digit]! <= contact)
      assert.ok(far.gaps[digit]! <= contact, `${name} ${digit} lost contact`);
    else {
      for (const bone of bones(digit)) assert.deepEqual(far.joints[bone], near.joints[bone]);
      assert.ok(Math.abs(far.gaps[digit]! - near.gaps[digit]!) <= back.y + 1e-9);
    }
  }
  console.log({ name, narrow: near.gaps, widened: far.gaps });
}
