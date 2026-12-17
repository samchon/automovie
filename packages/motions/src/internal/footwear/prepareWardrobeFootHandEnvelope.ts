import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HumanArmClearance";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import type { IWardrobeFootHandEnvelope } from "./prepare-wardrobe-foot-hand-envelope/IWardrobeFootHandEnvelope";

/** Bind the displayed hand and digits as fixed geometry on their wrist. */
export function prepareWardrobeFootHandEnvelope(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
  pose: IAutoMoviePose,
  shoe?: IAutoMovieMotionHumanColliders.IFramed,
): IWardrobeFootHandEnvelope {
  const wristBone: AutoMovieHumanoidBone = `${hand}Hand`;
  const segments = body.colliders.segments.filter(
    ({ bone }) =>
      bone === wristBone ||
      (bone.startsWith(hand) &&
        HUMAN_ARM_CLEARANCE_DIGITS.test(bone) &&
        AutoMovieCoreBoneIndex[bone as AutoMovieHumanoidBone] !== undefined),
  );
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    [wristBone, ...segments.map(({ bone }) => bone as AutoMovieHumanoidBone)],
  )(pose);
  const wrist: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.bone(
    bones[AutoMovieCoreBoneIndex[wristBone]]!,
  );
  const local = AutoMovieCoreRigidTransform.prepareRelative(wrist);
  const place = prepareHumanColliderPlacementPlace(segments, ({ shapes }) =>
    shapes.map(AutoMovieCorePhysics.preparePhysicalShapeBounds),
  );
  const parts = place(bones).map(({ bone, pose: world, prepared }) => ({
    digit: bone !== wristBone,
    world,
    local: local(world),
    bounds: prepared,
  }));
  function height(
    shoe: IAutoMovieRigidTransform,
    placed?: IAutoMovieRigidTransform,
  ): number {
    const relative = AutoMovieCoreRigidTransform.prepareRelative(shoe);
    const carry = placed === undefined
      ? undefined
      : AutoMovieCoreRigidTransform.prepareCompose(relative(placed));
    let top: number = 0;
    for (const part of parts) {
      if (!part.digit) continue;
      const frame: IAutoMovieRigidTransform = carry === undefined
        ? relative(part.world)
        : carry(part.local);
      for (const bounds of part.bounds)
        top = Math.max(top, bounds(frame).max.y);
    }
    return top;
  }
  const surfaces = shoe === undefined || shoe.shapes.length === 0
    ? parts
    : [
        ...parts,
        {
          local: shoe.pose,
          bounds: shoe.shapes.map(
            AutoMovieCorePhysics.preparePhysicalShapeBounds,
          ),
        },
      ];
  function lowest(
    rotation: IAutoMovieQuaternion,
    axis?: IAutoMovieVector3,
    carrying: boolean = false,
  ): number {
    const carry = AutoMovieCoreRigidTransform.prepareCompose({
      position: { x: 0, y: 0, z: 0 },
      rotation: axis === undefined
        ? rotation
        : AutoMovieCoreQuaternion.multiply(
            AutoMovieCoreQuaternion.inverse(
              AutoMovieCoreMath.rotationBetween({ x: 1, y: 0, z: 0 }, axis),
            ),
            rotation,
          ),
    });
    let bottom: number = 0;
    for (const part of carrying ? surfaces : parts) {
      const frame: IAutoMovieRigidTransform = carry(part.local);
      for (const bounds of part.bounds) {
        const { min } = bounds(frame);
        bottom = Math.min(bottom, axis === undefined ? min.y : min.x);
      }
    }
    return bottom;
  }
  return { height, lowest };
}
