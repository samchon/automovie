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

import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPropHold } from "../../perform/internal/HumanPropHold";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { humanHeldPoint } from "../../compose/internal/humanHeldPoint";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";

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
  const attached: IAutoMovieMotionHumanHeld.IPointResult = humanHeldPoint(
    held,
    screen.id,
  );
  const ear: IAutoMovieHumanoidSurfaces.IFrame =
    context.body.surfaces.regions[side === "left" ? "earLeft" : "earRight"];
  const arm: RegExp = new RegExp(
    `^${side}(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)`,
    "u",
  );
  const socket: AutoMovieHumanoidBone =
    context.body.surfaces.sockets[side === "left" ? "gripLeft" : "gripRight"]
      .bone;
  const requested: AutoMovieHumanoidBone[] = [ear.bone, socket];
  for (const bone of humanColliderBones(context.body))
    if (arm.test(bone) && !requested.includes(bone)) requested.push(bone);
  const place: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(context.body, requested);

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
  return (bones, interval): void => {
    const start: number = Math.max(ready, interval?.start ?? ready);
    const end: number = Math.min(relax, interval?.end ?? relax);
    if (start > end) return;
    const mid: number = (start + end) / 2;
    const witnesses: number[] = [start, mid, end];
    if (start < strokeEnd && strokeEnd < end && strokeEnd !== mid)
      witnesses.push(strokeEnd);
    for (const t of [...witnesses].sort((a, b) => a - b)) {
      const shown: ReturnType<typeof bones> = bones(t, requested);
      const head: IAutoMovieResolvedBone | undefined = shown[earAt];
      const skin: IAutoMovieMotionHumanColliders.IPlaced[] = place(shown);
      const skull: IAutoMovieMotionHumanColliders.IPlaced | undefined =
        skin.find((part): boolean => part.bone === ear.bone);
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
      const grip: IAutoMovieRigidTransform = HumanPropHold.frame(
        context.body,
        shown,
        { side },
      );
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        grip.position,
        AutoMovieEngineQuaternion.rotateVector(grip.rotation, attached.point),
      );
      const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        grip.rotation,
        attached.direction,
      );
      const earPlace: IAutoMovieHumanoidSurfaces.IPlaceResult =
        AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
          ear,
          head,
        );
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
      for (const shape of skull.shapes) {
        const nearest: IAutoMovieVector3 =
          AutoMovieEnginePhysics.physicalShapeSupport(
            skull.pose,
            shape,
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
        for (const part of skin) {
          if (!arm.test(part.bone)) continue;
          for (const collider of part.shapes) {
            const gap: number =
              AutoMovieEnginePhysics.physicalShapePairDistance(
                part.pose,
                collider,
                skull.pose,
                shape,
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
    }
  };
}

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
