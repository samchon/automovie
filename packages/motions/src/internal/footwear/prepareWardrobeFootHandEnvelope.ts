import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HumanArmClearance";
import { prepareHumanColliderPlacementPlace } from "../../posture/internal/prepareHumanColliderPlacementPlace";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/** Bind the displayed hand and digits as fixed geometry on their wrist. */
export function prepareWardrobeFootHandEnvelope(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
  pose: IAutoMoviePose,
): IWardrobeFootHandEnvelope {
  const wristBone: AutoMovieHumanoidBone = `${hand}Hand`;
  const segments = body.colliders.segments.filter(
    ({ bone }) =>
      bone === wristBone ||
      (bone.startsWith(hand) &&
        HUMAN_ARM_CLEARANCE_DIGITS.test(bone) &&
        AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone] !== undefined),
  );
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    [wristBone, ...segments.map(({ bone }) => bone as AutoMovieHumanoidBone)],
  )(pose);
  const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
    bones[AutoMovieEngineBoneIndex[wristBone]]!,
  );
  const local = AutoMovieEngineRigidTransform.prepareRelative(wrist);
  const place = prepareHumanColliderPlacementPlace(segments, ({ shapes }) =>
    shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeBounds),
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
    const relative = AutoMovieEngineRigidTransform.prepareRelative(shoe);
    const carry = placed === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareCompose(relative(placed));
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
  function lowest(rotation: IAutoMovieQuaternion, axis?: IAutoMovieVector3): number {
    const carry = AutoMovieEngineRigidTransform.prepareCompose({
      position: { x: 0, y: 0, z: 0 },
      rotation: axis === undefined
        ? rotation
        : AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(
              AutoMovieEngineMath.rotationBetween({ x: 1, y: 0, z: 0 }, axis),
            ),
            rotation,
          ),
    });
    let bottom: number = 0;
    for (const part of parts) {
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

interface IWardrobeFootHandEnvelope {
  /** Height of the fingers in the shoe frame, as entered or on a placed wrist. */
  height(shoe: IAutoMovieRigidTransform, wrist?: IAutoMovieRigidTransform): number;
  /** Minimum wrist-relative hand surface projected onto up or a supplied axis. */
  lowest(rotation: IAutoMovieQuaternion, axis?: IAutoMovieVector3): number;
}
