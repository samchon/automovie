import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HUMAN_ARM_CLEARANCE_DIGITS";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import type { IWardrobeFootMaterialWitness } from "./IWardrobeFootMaterialWitness";
import type { IMaterialPair } from "./wardrobe-foot-material/IMaterialPair";

/**
 * Bind the garment and chair solids to the body's displayed material parts.
 *
 * When `entryFootwear` is supplied, any pair that already overlaps deeper than
 * its film tolerance in the action's immutable entry state keeps that entered
 * depth as its baseline floor rather than refusing `t = 0`, while every pair
 * that entered clear keeps strict rigid/self tolerance (MoveIt2 `7c7fcaefc`,
 * `moveit_core/collision_detection/src/collision_common.cpp:AllowedCollisionMatrix`,
 * BSD-3-Clause; mirrors `HumanArmClearance.baseline`).
 */
export function wardrobeFootMaterial(
  context: IAutoMovieMotionHumanActionContext,
  hand: AutoMovieHumanSide,
  side: AutoMovieHumanSide,
  shoe: IAutoMovieMotionHumanProp,
  entryFootwear?: IAutoMovieRigidTransform,
): (
  bones: IAutoMovieResolvedBones,
  footwear: IAutoMovieRigidTransform,
) => IWardrobeFootMaterialWitness | undefined {
  const segments = context.body.colliders.segments;
  const indexed = segments.map(({ bone }, index) => ({ bone, index }));
  const arms = indexed.filter(({ bone }) =>
    bone === `${hand}UpperArm` ||
    bone === `${hand}LowerArm` ||
    bone === `${hand}Hand` ||
    (bone.startsWith(hand) && HUMAN_ARM_CLEARANCE_DIGITS.test(bone)),
  );
  const legs = indexed.filter(({ bone }) =>
    /^(left|right)(UpperLeg|LowerLeg|Foot|Toes)$/.test(bone),
  );
  const parts = [...arms, ...legs];
  const place = prepareHumanColliderPlacementPlace(
    parts.map(({ index }) => segments[index]!),
    (_segment, index) => parts[index]!.index,
  );
  const pairDepth = AutoMovieEngineFilmTolerance.SELF;
  const solidDepth = AutoMovieEngineFilmTolerance.RIGID;
  const supported = context.entry.supports.find(({ kind }) => kind === "seat");
  const chair = supported?.support.kind === "prop"
    ? context.prop(supported.support.subject)
    : undefined;
  const chairFrame: IAutoMovieRigidTransform | undefined =
    chair?.frame(context.entry.time);
  const shoeIndex: number = segments.length;
  const chairIndex: number = shoeIndex + 1;
  const pairs: IMaterialPair[] = [];
  for (const { bone, index } of arms)
    for (const leg of legs)
      if (context.body.tangle.related[index]?.[leg.index] !== true)
        bind(index, bone, segments[index]!.shapes, leg.index, leg.bone,
          segments[leg.index]!.shapes, pairDepth);
  for (const { bone, index } of parts) {
    bind(
      index,
      bone,
      segments[index]!.shapes,
      shoeIndex,
      shoe.subject,
      shoe.shapes ?? [],
      solidDepth,
    );
    if (chair !== undefined &&
        (arms.some((arm) => arm.index === index) ||
          bone === `${side}LowerLeg` || bone === `${side}Foot` ||
          bone === `${side}Toes`))
      bind(index, bone, segments[index]!.shapes, chairIndex, chair.prop.subject,
        chair.prop.shapes ?? [], solidDepth);
  }
  if (chair !== undefined)
    bind(shoeIndex, shoe.subject, shoe.shapes ?? [], chairIndex,
      chair.prop.subject, chair.prop.shapes ?? [], solidDepth);

  if (entryFootwear !== undefined) {
    const entryBones: IAutoMovieResolvedBones = preparePoseBones(context.body)(
      context.entry.pose,
    );
    const entryFrames: (IAutoMovieRigidTransform | undefined)[] = [];
    for (const { prepared, pose } of place(entryBones))
      entryFrames[prepared] = pose;
    entryFrames[shoeIndex] = entryFootwear;
    entryFrames[chairIndex] = chairFrame;
    for (const pair of pairs) {
      const first: IAutoMovieRigidTransform | undefined = entryFrames[pair.a];
      const second: IAutoMovieRigidTransform | undefined = entryFrames[pair.b];
      if (first === undefined || second === undefined) continue;
      const entryGap: number = pair.read(first, second, -pair.tolerance);
      if (entryGap < -pair.tolerance) pair.tolerance = -entryGap + 1e-9;
    }
  }

  return (bones, footwear) => {
    const frames: (IAutoMovieRigidTransform | undefined)[] = [];
    for (const { prepared, pose } of place(bones)) frames[prepared] = pose;
    frames[shoeIndex] = footwear;
    frames[chairIndex] = chairFrame;
    let clash: IWardrobeFootMaterialWitness | undefined;
    for (const { a, b, tolerance, read, parts } of pairs) {
      const first: IAutoMovieRigidTransform | undefined = frames[a];
      const second: IAutoMovieRigidTransform | undefined = frames[b];
      if (first === undefined || second === undefined) continue;
      const guard: number = -tolerance - (clash?.excess ?? 0);
      const gap: number = read(first, second, guard);
      if (gap < guard) clash = { parts, gap, excess: -gap - tolerance };
    }
    return clash;
  };

  function bind(
    a: number,
    aName: string,
    aShapes: readonly IAutoMoviePhysicalShape[],
    b: number,
    bName: string,
    bShapes: readonly IAutoMoviePhysicalShape[],
    tolerance: number,
  ): void {
    for (const first of aShapes)
      for (const second of bShapes)
        pairs.push({
          a,
          b,
          tolerance,
          parts: `${aName}/${first.id} and ${bName}/${second.id}`,
          read: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(first, second),
        });
  }
}
