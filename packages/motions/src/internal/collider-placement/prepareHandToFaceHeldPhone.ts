import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanHeld } from "../compose/motionHumanHeld";
import { prepareHumanHeldPoint } from "../held-prop/prepareHumanHeldPoint";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanGripFrame } from "../object-grips/prepareHumanGripFrame";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "./prepareHumanCollidersPlaced";

/**
 * Prepare the displayed check of a phone held to the ear against the skull and
 * the holding arm.
 *
 * Returns none for a prop other than one rigid box with a screen on a face.
 */
export function prepareHandToFaceHeldPhone(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  subject: string,
  clock: IAutoMovieMotionClock,
): IAutoMovieMotionHumanActionPlan["verifyDisplayed"] {
  const prop: IAutoMovieMotionHumanProp = context.prop(subject).prop;
  const box: IAutoMoviePhysicalShape | undefined = prop.shapes?.[0];
  if (
    prop.fixed === true ||
    prop.motion !== undefined ||
    prop.soft !== undefined ||
    prop.softSpan !== undefined ||
    prop.poseAt !== undefined ||
    prop.hasArticulations === true ||
    (prop.hasArticulations === undefined && prop.articulate !== undefined) ||
    prop.shapes?.length !== 1 ||
    box?.kind !== "box"
  )
    return undefined;

  const screen: IAutoMovieAffordance | undefined = prop.affordances?.find(
    (affordance): boolean => affordance.id === "screen",
  );
  if (screen?.kind !== "surface" || screen.direction !== "normal")
    return undefined;
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    screen.frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  if (!onBoxFace(box, screen.frame.translation, normal)) return undefined;

  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    subject,
  );
  // The screen's rigid placement in the acquired grip is fixed. Bind it with
  // the neutral collider selection and read only the displayed frames below.
  const attached: IAutoMovieMotionHumanHeld.IPointResult =
    prepareHumanHeldPoint(held)(screen.id);
  const ear: IAutoMovieHumanoidSurfaces.IFrame =
    context.body.surfaces.regions[side === "left" ? "earLeft" : "earRight"];
  // The bones of the holding arm and its hand.
  const arm: (bone: AutoMovieHumanoidBone) => boolean = (
    bone: AutoMovieHumanoidBone,
  ): boolean => ARM[side][bone] === true;
  const socket: AutoMovieHumanoidBone =
    context.body.surfaces.sockets[side === "left" ? "gripLeft" : "gripRight"]
      .bone;
  const requested: AutoMovieHumanoidBone[] = [ear.bone, socket];
  for (const bone of context.body.colliders.bones)
    if (arm(bone) && bone !== ear.bone && bone !== socket) requested.push(bone);
  // The skull's segment, resolved once from the ear's bone.
  const skullSegment: IAutoMovieMotionHumanColliders.ISegment | undefined =
    context.body.colliders.segments.find(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        segment.bone === ear.bone,
    );
  const skullShapes: readonly IAutoMoviePhysicalShape[] =
    skullSegment?.shapes ?? [];
  const supports: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSupport
  >[] = skullShapes.map(
    (
      shape: IAutoMoviePhysicalShape,
    ): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSupport> =>
      AutoMovieEnginePhysics.preparePhysicalShapeSupport(shape),
  );
  // The placement carries each segment's preparation with its entry: whether
  // it is the skull's or an arm's, and each arm shape's distance to each skull
  // shape.
  const place: ReturnType<typeof prepareHumanCollidersPlaced<ICase>> =
    prepareHumanCollidersPlaced(
      context.body,
      requested,
      (segment: IAutoMovieMotionHumanColliders.ISegment): ICase => {
        const lateral: boolean = arm(segment.bone as AutoMovieHumanoidBone);
        return {
          skull: segment === skullSegment,
          arm: lateral,
          gaps: lateral
            ? segment.shapes.map((collider: IAutoMoviePhysicalShape): IGap[] =>
                skullShapes.map((shape: IAutoMoviePhysicalShape): IGap =>
                  AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                    collider,
                    shape,
                  ),
                ),
              )
            : [],
        };
      },
    );
  const placeEar: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    ear,
  );
  const frameOf: ReturnType<typeof prepareHumanGripFrame> =
    prepareHumanGripFrame(context.body, { side });

  const ready: number = context.offset + clock.time("ready");
  const strokeEnd: number = context.offset + clock.time("strokeEnd");
  const relax: number = context.offset + clock.time("relax");
  const earAt: number = AutoMovieEngineBoneIndex[ear.bone];
  const socketAt: number = AutoMovieEngineBoneIndex[socket];
  const refuse: ReturnType<typeof prepareRefusal> = prepareRefusal(
    context,
    side,
    subject,
  );
  return (prepareBones, interval): void => {
    const start: number = Math.max(ready, interval?.start ?? ready);
    const end: number = Math.min(relax, interval?.end ?? relax);
    if (start > end) return;
    const bones = prepareBones(requested);
    const mid: number = (start + end) / 2;
    const witnesses: number[] = [start, mid, end];
    if (start < strokeEnd && strokeEnd < end && strokeEnd !== mid)
      witnesses.push(strokeEnd);
    for (const t of [...witnesses].sort((a, b) => a - b)) {
      const shown: ReturnType<typeof bones> = bones(t);
      const head: IAutoMovieResolvedBone | undefined = shown[earAt];
      const skin: IHumanColliderPlacementPlaced<ICase>[] = place(shown);
      let skull: IHumanColliderPlacementPlaced<ICase> | undefined;
      const arms: IHumanColliderPlacementPlaced<ICase>[] = [];
      for (const part of skin) {
        if (part.prepared.skull) skull = part;
        if (part.prepared.arm) arms.push(part);
      }
      if (
        head === undefined ||
        skull === undefined ||
        skull.shapes.length === 0
      )
        throw refuse(
          t,
          "the displayed ear has no supporting head collider",
          null,
        );

      if (shown[socketAt] === undefined)
        throw refuse(t, "the acquired grip has no displayed wrist", null);
      const grip: IAutoMovieRigidTransform = frameOf(shown);
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        grip.position,
        AutoMovieEngineQuaternion.rotateVector(grip.rotation, attached.point),
      );
      const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        grip.rotation,
        attached.direction,
      );
      const earPlace: IAutoMovieHumanoidSurfaces.IPlaceResult = placeEar(head);
      const miss: number = AutoMovieEngineVector3.distance(
        point,
        earPlace.point,
      );
      if (miss > HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000)
        throw refuse(
          t,
          `the displayed screen misses the ear by ${millimetres(miss)} mm`,
          miss,
        );
      if (AutoMovieEngineVector3.dot(facing, earPlace.normal) >= 0)
        throw refuse(
          t,
          "the displayed screen faces away from the anatomical ear",
          null,
        );

      // The physical case lies behind its verified front face. The entire
      // skull must stay on the other side of that plane.
      for (let j: number = 0; j < skull.shapes.length; ++j) {
        const nearest: IAutoMovieVector3 = supports[j]!(
          skull.pose,
          AutoMovieEngineVector3.scale(facing, -1),
        );
        const clearance: number = AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(nearest, point),
          facing,
        );
        if (clearance < -ROUNDING)
          throw refuse(
            t,
            `the displayed case crosses the head's supporting plane by ${millimetres(-clearance)} mm`,
            clearance,
          );
        for (const part of arms)
          for (let i: number = 0; i < part.shapes.length; ++i) {
            const gap: number = part.prepared.gaps[i]![j]!(
              part.pose,
              skull.pose,
            );
            if (gap < -ROUNDING)
              throw refuse(
                t,
                `the displayed ${part.bone} crosses the head by ${millimetres(-gap)} mm`,
                gap,
              );
          }
      }
    }
  };
}

/**
 * One collider segment the displayed check reads: the index of its bone, whether
 * it is the skull's or an arm's, and each arm shape's distance to each skull
 * shape.
 */
interface ICase {
  skull: boolean;
  arm: boolean;
  gaps: IGap[][];
}

/**
 * The bones of an arm and its hand, by the holding side: the upper arm, the
 * forearm, the hand and the fifteen bones of the digits.
 */
const ARM: Readonly<
  Record<AutoMovieHumanSide, Readonly<Partial<Record<AutoMovieHumanoidBone, true>>>>
> = {
  left: {
    leftUpperArm: true,
    leftLowerArm: true,
    leftHand: true,
    leftThumbMetacarpal: true,
    leftThumbProximal: true,
    leftThumbDistal: true,
    leftIndexProximal: true,
    leftIndexIntermediate: true,
    leftIndexDistal: true,
    leftMiddleProximal: true,
    leftMiddleIntermediate: true,
    leftMiddleDistal: true,
    leftRingProximal: true,
    leftRingIntermediate: true,
    leftRingDistal: true,
    leftLittleProximal: true,
    leftLittleIntermediate: true,
    leftLittleDistal: true,
  },
  right: {
    rightUpperArm: true,
    rightLowerArm: true,
    rightHand: true,
    rightThumbMetacarpal: true,
    rightThumbProximal: true,
    rightThumbDistal: true,
    rightIndexProximal: true,
    rightIndexIntermediate: true,
    rightIndexDistal: true,
    rightMiddleProximal: true,
    rightMiddleIntermediate: true,
    rightMiddleDistal: true,
    rightRingProximal: true,
    rightRingIntermediate: true,
    rightRingDistal: true,
    rightLittleProximal: true,
    rightLittleIntermediate: true,
    rightLittleDistal: true,
  },
};

/**
 * A shape's signed distance to another's, from the two parent poses.
 */
type IGap = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
>;

function prepareRefusal(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  subject: string,
): (
  t: number,
  reason: string,
  value: number | null,
) => AutoMovieMotionHumanRefusal {
  const fix: string = `pick up ${subject} with its screen facing the ear in the ${side} hand, or choose a grip and hand that let the case and arm clear the head`;
  return (
    t: number,
    reason: string,
    value: number | null,
  ): AutoMovieMotionHumanRefusal =>
    new AutoMovieMotionHumanRefusal({
      kind: "reach",
      performer: context.subject,
      act: "handToFace",
      axis: "region",
      value,
      reason: `${reason} at ${t.toFixed(3)} s`,
      fix,
    });
}

function onBoxFace(
  box: IAutoMoviePhysicalShapeBox,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): boolean {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    box.transform.rotation,
  );
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.subtract(point, box.transform.position),
  );
  const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    normal,
  );
  const axes: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];
  return (
    axes.every(
      (axis): boolean =>
        Math.abs(local[axis]) <= box.halfExtents[axis] + ROUNDING,
    ) &&
    axes.some(
      (axis): boolean =>
        Math.abs(Math.abs(facing[axis]) - 1) <= ROUNDING &&
        axes.every(
          (other): boolean =>
            other === axis || Math.abs(facing[other]) <= ROUNDING,
        ) &&
        Math.abs(
          local[axis] - Math.sign(facing[axis]) * box.halfExtents[axis],
        ) <= ROUNDING,
    )
  );
}

function millimetres(metres: number): string {
  return (1000 * metres).toFixed(3);
}

const ROUNDING: number = 1e-8;
