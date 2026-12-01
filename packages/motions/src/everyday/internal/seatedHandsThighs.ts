import { listResolvedBones } from "../../posture/internal/listResolvedBones";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieAngleRange,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanArmTargetGoal } from "../../compose/internal/humanArmTargetGoal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { handReach } from "./handReach";
import type { prepareSeatedPalms } from "./prepareSeatedPalms";
import { prepareThighSkin } from "./prepareThighSkin";
import { seatedFlatHand } from "./seatedFlatHand";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";

/*
 * Seated palms on the thighs (`seatedHands`): each palm's goal laid on its own
 * front thigh, fingers along the thigh within the wrist's deviation of the
 * arm's line, met on the thigh's own collider and kept clear of it by the flat
 * hand's reach and the thigh's curve, and a moving hand separated from the
 * thigh along the wrist's radial direction.
 */
export namespace seatedHandsThighs {
  /*
   * Profile-local thigh intersections and hand extents for a seated phase.
   */
  export type PalmRests = ReturnType<typeof prepareSeatedPalms>;
  /*
   * Separate the moving hand from the current thigh along the wrist's radial
   * direction. The two convex support extents give the least outward
   * translation on that ray, in metres.
   */
  export function clearThigh(
    body: IAutoMovieMotionHumanBody,
    shaped: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    bones: IAutoMovieResolvedBones,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    const bone: AutoMovieHumanoidBone = `${side}UpperLeg`;
    const thigh: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex[bone]]!;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
        thigh.worldPosition,
      ),
    );
    const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      thigh.worldPosition,
    );
    const radial: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      arm,
      axis,
      -AutoMovieEngineVector3.dot(arm, axis),
    );
    if (AutoMovieEngineVector3.length(radial) === 0) return point;
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(radial);
    const only: IAutoMovieResolvedBones = listResolvedBones([thigh]);
    let surface: number = -Infinity;
    for (const placed of HumanColliderPlacement(body, only))
      for (const shape of placed.shapes)
        surface = Math.max(
          surface,
          AutoMovieEnginePhysics.physicalShapeSpan(
            placed.pose,
            shape,
            normal,
          )[1],
        );
    if (surface === -Infinity) return point;
    const depth: number = handReach(
      body,
      { ...shaped, limbs: {} },
      side,
      rotation,
      "wrist",
    )(AutoMovieEngineVector3.scale(normal, -1));
    return AutoMovieEngineVector3.addScaled(
      point,
      normal,
      Math.max(0, surface + depth - AutoMovieEngineVector3.dot(point, normal)),
    );
  }

  /*
   * How far each resting palm lies slid along its thigh toward the knee from
   * the thigh's front region, metres (`entered`).
   */
  export type Slides = Partial<Record<AutoMovieHumanSide, number>>;

  /*
   * Measure only target surfaces this invocation will return.
   * Parameter body: The body.
   * Parameter posture: The posture with its legs placed.
   * Parameter bones: Its resolved thigh, knee, shoulder and hand bones.
   * Parameter sides: The hands to rest.
   * Parameter skin: The palms and thigh skin prepared once for the law.
   * Parameter fixed: Each palm's slide along its thigh, metres, where its
   * action keeps a palm where it already lies (`entered`); the thigh's front
   * region where none is kept.
   * Returns: Each resting arm's goal.
   */
  export function thighs(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    sides: readonly AutoMovieHumanSide[],
    skin?: PalmRests,
    fixed?: Slides,
  ): IAutoMovieMotionHumanPosture["limbs"] {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const side of sides)
      limbs[`${side}Arm`] = restOn(
        body,
        posture,
        bones,
        side,
        skin,
        fixed?.[side] ?? 0,
      );
    return limbs;
  }

  /*
   * How far a palm lying on its thigh lies slid along it from the thigh's
   * front region, metres: its palm's place along the thigh, as a rest a
   * previous action laid reads to the action that bears on it.
   * Parameter body: The body.
   * Parameter bones: The resolved bones, the hand and the leg among them.
   * Parameter side: The hand.
   * Returns: The slide; zero or less at the region or behind it.
   */
  export function entered(
    body: IAutoMovieMotionHumanBody,
    bones: IAutoMovieResolvedBones,
    side: AutoMovieHumanSide,
  ): number {
    const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
      body.surfaces.regions[
        `thighFront${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion
      ];
    const thigh: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex[frame.bone]]!;
    const region: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      thigh.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(thigh.worldRotation, frame.point),
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
        thigh.worldPosition,
      ),
    );
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(
        HumanHand.frame(body, bones, side, "palm", "flat").point,
        region,
      ),
      toward,
    );
  }

  /*
   * One resting palm's goal: the palm at the thigh's front region, slid the
   * given distance toward the knee.
   */
  function restOn(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    side: AutoMovieHumanSide,
    skin: PalmRests | undefined,
    slide: number,
  ): IAutoMovieHumanLimbGoal {
    const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
      body.surfaces.regions[
        `thighFront${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion
      ];
    const thigh: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex[frame.bone]]!;
    const region: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      thigh.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(thigh.worldRotation, frame.point),
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      thigh.worldRotation,
      frame.normal,
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
      thigh.worldPosition,
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(along);
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      region,
      toward,
      slide,
    );
    // The palm lies on the thigh at any heading about its normal: the
    // fingers point along the thigh where the arm's own line from the
    // shoulder to the contact allows it, and within the wrist's deviation of
    // that line otherwise (`heading`). Along an astride rider's splayed thigh
    // the fingers asked the forearm for a twist beyond its range, which the
    // fit met at the range's end with the forearm folded into the trunk.
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition,
    );
    const laidReach: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      reach,
      normal,
      -AutoMovieEngineVector3.dot(reach, normal),
    );
    const rotation: IAutoMovieQuaternion = HumanHand.rotation(side, {
      fingers: heading(
        side,
        along,
        laidReach,
        normal,
        AutoMovieEngineVector3.subtract(thigh.worldPosition, posture.root),
      ),
      palm: AutoMovieEngineVector3.scale(normal, -1),
    });
    return humanArmTargetGoal(body, side, {
      surface: "palm",
      shape: "flat",
      point: laid(
        body,
        posture,
        side,
        rotation,
        frame.bone,
        thigh,
        point,
        normal,
        skin?.[side],
        slide > 0,
      ),
      rotation,
      bend: AutoMovieMotionHumanBend.hang(body, posture, side, 0.2),
    });
  }

  /*
   * The palm's place on a thigh: the thigh's own collider met along the
   * surface's normal, by a ray from outside the thigh's bounding ball, then the
   * flat hand's colliders kept clear of it by how far they reach past the palm
   * toward the thigh (`handReach`) and by the thigh's curve under the palm's
   * sides, so the resting hand touches the thigh without entering it. The
   * surface region's point stands in where the ray finds no collider.
   */
  function laid(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    rotation: IAutoMovieQuaternion,
    _bone: AutoMovieHumanoidBone,
    thigh: IAutoMovieResolvedBone,
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    prepared?: PalmRests[AutoMovieHumanSide],
    slid: boolean = false,
  ): IAutoMovieVector3 {
    const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(normal, -1);
    // The prepared skin hit is the region point's; a slid palm casts its own.
    const skin: IAutoMovieVector3 =
      prepared === undefined || slid
        ? prepareThighSkin.cast(body, listResolvedBones([thigh]), point, normal)
        : prepared.skin(thigh);
    const depth: number =
      prepared === undefined
        ? handReach(
            body,
            seatedFlatHand(body, { ...posture, limbs: {} }, side, 1),
            side,
            rotation,
            "palm",
          )(inward)
        : prepared.reach(
            AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.inverse(rotation),
              inward,
            ),
          );
    // The thigh curves away under the palm's sides, which the reach along
    // the normal at its middle does not see: the flat hand is lifted by the
    // sagitta of its half breadth on the thigh's radius, so its thumb and
    // little finger clear the curve too.
    const half: number = (PALM_BREADTH * body.measure.hand) / 2;
    const sagitta: number = (half * half) / (2 * body.measure.thighRadius);
    return AutoMovieEngineVector3.addScaled(skin, normal, depth + sagitta);
  }
}

/*
 * A hand's breadth across the palm as a share of its length (provisional
 * anthropometric ratio).
 */
const PALM_BREADTH: number = 0.45;

/*
 * The fingers' direction for a palm laid on a surface: the surface's own
 * direction (along the thigh) where it lies within the wrist's deviation of the
 * arm's line laid into the surface, else that line turned by the deviation
 * toward it. The deviation is the side of the rig's wrist deviation range
 * (`AutoMovieEngineDefaultHumanoidRom`, the hand's abduction) the turn goes to: for a palm
 * laid down, fingers turned away from the body's midline turn toward the little
 * finger, ulnar deviation, the wider side of the range, and fingers turned
 * toward the midline radially, the narrower (the table's -30 and 20 degrees;
 * the American Academy of Orthopaedic Surgeons' norms, Greene and Heckman 1994,
 * give ulnar 30 and radial 20).
 */
function heading(
  side: AutoMovieHumanSide,
  along: IAutoMovieVector3,
  reach: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  lateral: IAutoMovieVector3,
): IAutoMovieVector3 {
  const laid: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    along,
    normal,
    -AutoMovieEngineVector3.dot(along, normal),
  );
  if (
    AutoMovieEngineVector3.length(reach) <= 1e-9 ||
    AutoMovieEngineVector3.length(laid) <= 1e-9
  )
    return along;
  const range: IAutoMovieAngleRange =
    AutoMovieEngineDefaultHumanoidRom[`${side}Hand`]!.abduction!;
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(normal);
  const r: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(reach);
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(laid);
  const ulnar: boolean =
    AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(a, r), lateral) >
    0;
  const deviation: number = ulnar
    ? Math.max(Math.abs(range.min), Math.abs(range.max))
    : Math.min(Math.abs(range.min), Math.abs(range.max));
  const turn: number =
    (Math.atan2(
      AutoMovieEngineVector3.dot(AutoMovieEngineVector3.cross(r, a), n),
      AutoMovieEngineVector3.dot(r, a),
    ) *
      180) /
    Math.PI;
  if (Math.abs(turn) <= deviation) return along;
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.fromAxisAngle(n, Math.sign(turn) * deviation),
    r,
  );
}
