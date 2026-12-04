import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { listResolvedBones } from "../../internal/prop-interception/listResolvedBones";
import { prepareHumanCollidersPlaced } from "../../internal/collider-placement/prepareHumanCollidersPlaced";
import { prepareHandReach } from "./prepareHandReach";
import { prepareSeatedFlatHand } from "../../internal/seated-placement/prepareSeatedFlatHand";
import type { prepareSeatedPalms } from "../../internal/rider-placement/mount-transfers/prepareSeatedPalms";
import { prepareThighSkin } from "./prepareThighSkin";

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
   * Parameter body: The body.
   * Parameter side: The hand.
   * Returns: From the posture the hand is shaped on, its resolved bones, the
   * point and the rotation, the point moved clear.
   */
  export function prepareClearThigh(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    shaped: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieVector3 {
    const upperLeg: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperLeg
        : AutoMovieEngineBoneIndex.rightUpperLeg;
    const lowerLeg: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg;
    // The thigh's collider with the span of each of its shapes.
    const place: ReturnType<
      typeof prepareHumanCollidersPlaced<
        ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>[]
      >
    > = prepareHumanCollidersPlaced(
      body,
      [side === "left" ? "leftUpperLeg" : "rightUpperLeg"],
      (
        segment: IAutoMovieMotionHumanColliders.ISegment,
      ): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>[] =>
        segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): ReturnType<
            typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan
          > => AutoMovieEnginePhysics.preparePhysicalShapeSpan(shape),
        ),
    );
    const wrist: ReturnType<typeof prepareHandReach> = prepareHandReach(
      body,
      side,
      "wrist",
    );
    return (
      shaped: IAutoMovieMotionHumanPosture,
      bones: IAutoMovieResolvedBones,
      point: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieVector3 => {
      const thigh: IAutoMovieResolvedBone = bones[upperLeg]!;
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          bones[lowerLeg]!.worldPosition,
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
      const normal: IAutoMovieVector3 =
        AutoMovieEngineVector3.normalize(radial);
      const only: IAutoMovieResolvedBones = listResolvedBones([thigh]);
      let surface: number = -Infinity;
      for (const placed of place(only))
        for (const span of placed.prepared)
          surface = Math.max(surface, span(placed.pose, normal)[1]);
      if (surface === -Infinity) return point;
      const depth: number = wrist({ ...shaped, limbs: {} })(
        rotation,
        AutoMovieEngineVector3.scale(normal, -1),
      );
      return AutoMovieEngineVector3.addScaled(
        point,
        normal,
        Math.max(
          0,
          surface + depth - AutoMovieEngineVector3.dot(point, normal),
        ),
      );
    };
  }

  /*
   * How far each resting palm lies slid along its thigh toward the knee from
   * the thigh's front region, metres (`prepareEntered`).
   */
  export type Slides = Partial<Record<AutoMovieHumanSide, number>>;

  /*
   * Measure only target surfaces this invocation will return.
   * Parameter body: The body.
   * Parameter sides: The hands to rest.
   * Parameter skin: The palms and thigh skin prepared once for the law.
   * Returns: From the posture with its legs placed, its resolved thigh, knee,
   * shoulder and hand bones, and each palm's slide along its thigh, metres,
   * where its action keeps a palm where it already lies (`prepareEntered`; the
   * thigh's front region where none is kept), each resting arm's goal.
   */
  export function prepareThighs(
    body: IAutoMovieMotionHumanBody,
    sides: readonly AutoMovieHumanSide[],
    skin?: PalmRests,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    fixed?: Slides,
  ) => IAutoMovieMotionHumanPosture["limbs"] {
    const resting: IResting[] = sides.map(
      (side: AutoMovieHumanSide): IResting => ({
        side,
        goal: prepareRestOn(
          body,
          side,
          skin === undefined
            ? undefined
            : side === "left"
              ? skin.left
              : skin.right,
        ),
      }),
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      bones: IAutoMovieResolvedBones,
      fixed?: Slides,
    ): IAutoMovieMotionHumanPosture["limbs"] => {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const { side, goal } of resting) {
        const arm: IAutoMovieHumanLimbGoal = goal(
          posture,
          bones,
          (side === "left" ? fixed?.left : fixed?.right) ?? 0,
        );
        if (side === "left") limbs.leftArm = arm;
        else limbs.rightArm = arm;
      }
      return limbs;
    };
  }

  /*
   * How far a palm lying on its thigh lies slid along it from the thigh's
   * front region, metres: its palm's place along the thigh, as a rest a
   * previous action laid reads to the action that bears on it.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Returns: From the resolved bones, the hand and the leg among them, the
   * slide; zero or less at the region or behind it.
   */
  export function prepareEntered(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (bones: IAutoMovieResolvedBones) => number {
    const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"]["thighFrontLeft"] =
      side === "left"
        ? body.surfaces.regions.thighFrontLeft
        : body.surfaces.regions.thighFrontRight;
    const thighAt: number = AutoMovieEngineBoneIndex[frame.bone];
    const lowerLeg: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg;
    const palm: ReturnType<typeof HumanHand.prepareFrame> =
      HumanHand.prepareFrame(body, side, "palm", "flat");
    return (bones: IAutoMovieResolvedBones): number => {
      const thigh: IAutoMovieResolvedBone = bones[thighAt]!;
      const region: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        thigh.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          thigh.worldRotation,
          frame.point,
        ),
      );
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          bones[lowerLeg]!.worldPosition,
          thigh.worldPosition,
        ),
      );
      return AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(palm(bones).point, region),
        toward,
      );
    };
  }

  /*
   * One resting palm's goal: the palm at the thigh's front region, slid the
   * given distance toward the knee.
   */
  function prepareRestOn(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    skin: PalmRests[AutoMovieHumanSide] | undefined,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    slide: number,
  ) => IAutoMovieHumanLimbGoal {
    const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"]["thighFrontLeft"] =
      side === "left"
        ? body.surfaces.regions.thighFrontLeft
        : body.surfaces.regions.thighFrontRight;
    const thighAt: number = AutoMovieEngineBoneIndex[frame.bone];
    const lowerLeg: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg;
    const upperArm: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm;
    const headingOf: ReturnType<typeof prepareHeading> = prepareHeading(side);
    const laidOn: ReturnType<typeof prepareLaid> = prepareLaid(
      body,
      side,
      skin,
    );
    const rotate: ReturnType<typeof HumanHand.prepareRotation> =
      HumanHand.prepareRotation(side);
    const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
      AutoMovieMotionHumanBend.prepareHang(body, side, 0.2);
    const targetGoal: ReturnType<typeof prepareHumanArmTargetGoal> =
      prepareHumanArmTargetGoal(body, side);
    return (
      posture: IAutoMovieMotionHumanPosture,
      bones: IAutoMovieResolvedBones,
      slide: number,
    ): IAutoMovieHumanLimbGoal => {
      const thigh: IAutoMovieResolvedBone = bones[thighAt]!;
      const region: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        thigh.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          thigh.worldRotation,
          frame.point,
        ),
      );
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        thigh.worldRotation,
        frame.normal,
      );
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        bones[lowerLeg]!.worldPosition,
        thigh.worldPosition,
      );
      const toward: IAutoMovieVector3 =
        AutoMovieEngineVector3.normalize(along);
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        region,
        toward,
        slide,
      );
      // The palm lies on the thigh at any heading about its normal: the
      // fingers point along the thigh where the arm's own line from the
      // shoulder to the contact allows it, and within the wrist's deviation of
      // that line otherwise (`prepareHeading`). Along an astride rider's
      // splayed thigh the fingers asked the forearm for a twist beyond its
      // range, which the fit met at the range's end with the forearm folded
      // into the trunk.
      const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        point,
        bones[upperArm]!.worldPosition,
      );
      const laidReach: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        reach,
        normal,
        -AutoMovieEngineVector3.dot(reach, normal),
      );
      const rotation: IAutoMovieQuaternion = rotate({
        fingers: headingOf(
          along,
          laidReach,
          normal,
          AutoMovieEngineVector3.subtract(thigh.worldPosition, posture.root),
        ),
        palm: AutoMovieEngineVector3.scale(normal, -1),
      });
      return targetGoal({
        surface: "palm",
        shape: "flat",
        point: laidOn(posture, rotation, thigh, point, normal, slide > 0),
        rotation,
        bend: hang(posture),
      });
    };
  }

  /*
   * The palm's place on a thigh: the thigh's own collider met along the
   * surface's normal, by a ray from outside the thigh's bounding ball, then the
   * flat hand's colliders kept clear of it by how far they reach past the palm
   * toward the thigh (`handReach`) and by the thigh's curve under the palm's
   * sides, so the resting hand touches the thigh without entering it. The
   * surface region's point stands in where the ray finds no collider.
   */
  function prepareLaid(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    prepared: PalmRests[AutoMovieHumanSide] | undefined,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    rotation: IAutoMovieQuaternion,
    thigh: IAutoMovieResolvedBone,
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    slid: boolean,
  ) => IAutoMovieVector3 {
    // The thigh curves away under the palm's sides, which the reach along
    // the normal at its middle does not see: the flat hand is lifted by the
    // sagitta of its half breadth on the thigh's radius, so its thumb and
    // little finger clear the curve too.
    const half: number = (PALM_BREADTH * body.measure.hand) / 2;
    const sagitta: number = (half * half) / (2 * body.measure.thighRadius);
    const flat: ReturnType<typeof prepareSeatedFlatHand> =
      prepareSeatedFlatHand(body, side);
    const cast: ReturnType<typeof prepareThighSkin.prepareCast> =
      prepareThighSkin.prepareCast(body);
    const reachOf: ReturnType<typeof prepareHandReach> = prepareHandReach(
      body,
      side,
      "palm",
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      rotation: IAutoMovieQuaternion,
      thigh: IAutoMovieResolvedBone,
      point: IAutoMovieVector3,
      normal: IAutoMovieVector3,
      slid: boolean,
    ): IAutoMovieVector3 => {
      const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        normal,
        -1,
      );
      // The prepared skin hit is the region point's; a slid palm casts its own.
      const skin: IAutoMovieVector3 =
        prepared === undefined || slid
          ? cast(listResolvedBones([thigh]))(point, normal)
          : prepared.skin(thigh);
      const depth: number =
        prepared === undefined
          ? reachOf(flat({ ...posture, limbs: {} }, 1))(rotation, inward)
          : prepared.reach(rotation, inward);
      return AutoMovieEngineVector3.addScaled(skin, normal, depth + sagitta);
    };
  }
}

/*
 * One hand resting on its thigh: its side and its goal at a posture, its bones
 * and its slide.
 */
interface IResting {
  side: AutoMovieHumanSide;
  goal: (
    posture: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    slide: number,
  ) => IAutoMovieHumanLimbGoal;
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
 * Parameter side: The hand.
 * Returns: From the thigh's direction, the arm's line, the surface's normal and
 * the lateral direction of the hand from the body, the fingers' direction.
 */
function prepareHeading(
  side: AutoMovieHumanSide,
): (
  along: IAutoMovieVector3,
  reach: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  lateral: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const range: IAutoMovieAngleRange = (
    side === "left"
      ? AutoMovieEngineDefaultHumanoidRom.leftHand!
      : AutoMovieEngineDefaultHumanoidRom.rightHand!
  ).abduction!;
  const wide: number = Math.max(Math.abs(range.min), Math.abs(range.max));
  const narrow: number = Math.min(Math.abs(range.min), Math.abs(range.max));
  return (
    along: IAutoMovieVector3,
    reach: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    lateral: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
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
    const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(normal);
    const r: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(reach);
    const a: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(laid);
    const ulnar: boolean =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(a, r),
        lateral,
      ) > 0;
    const deviation: number = ulnar ? wide : narrow;
    const turn: number =
      (Math.atan2(
        AutoMovieEngineVector3.dot(AutoMovieEngineVector3.cross(r, a), n),
        AutoMovieEngineVector3.dot(r, a),
      ) *
        180) /
      Math.PI;
    if (Math.abs(turn) <= deviation) return along;
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle(n)(Math.sign(turn) * deviation),
      r,
    );
  };
}
