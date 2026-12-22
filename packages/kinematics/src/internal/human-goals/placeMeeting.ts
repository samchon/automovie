import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTargetMeeting as Meeting,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { handSite } from "./handSite";
import type { IGoalContext } from "./IGoalContext";
import { meetingPalm } from "./meetingPalm";

const up: Vector = { x: 0, y: 1, z: 0 };
const forward: Vector = { x: 0, y: 0, z: 1 };

/** Place an unplaced two-hand meeting where the reference shows it: between the
 * participants' shoulders at one share of both reaches, at the mean of the
 * declared height read on both bodies. How each body gets there is the solve's.
 *
 * @returns Undefined when an arm or the declared height is not measured, or when
 *   one shoulder stands over the other.
 */
export function placeMeeting(
  context: IGoalContext,
  start: number,
  placement: Pick<IAutoMovieMotionHumanMeeting.ISharePlacement, "roll"> & {
    readonly height: IAutoMovieMotionHumanTargetGrid.Height;
    readonly facing: IAutoMovieMotionHumanMeeting.KindFacing;
  },
  first: Meeting["meeting"]["roles"][number],
  second: Meeting["meeting"]["roles"][number],
  surface: IAutoMovieMotionHumanHand.Surface = "palm",
  clasp: boolean = false,
): readonly [shared: Frame, first: Frame["rotation"], second: Frame["rotation"]] | undefined {
  function measure({ subject, side }: typeof first) {
    if (typeof side !== "string") return;
    const actor = context.base(subject, { filmSecond: start });
    const rig = context.rigs.get(subject);
    const site = rig?.sites.get(handSite(side, surface));
    const shoulder = actor?.bones?.[Index[`${side}UpperArm`]];
    const elbow = actor?.bones?.[Index[`${side}LowerArm`]];
    const wrist = actor?.bones?.[Index[`${side}Hand`]];
    const hips = actor?.bones?.[Index.hips];
    if (!actor || !rig || !site || !shoulder || !elbow || !wrist || !hips) return;
    const world = Rigid.preparePoint(actor.root);
    const shoulderW = world(shoulder.worldPosition);
    const elbowW = world(elbow.worldPosition);
    const hipW = world(hips.worldPosition);
    const head = actor.bones?.[Index.head];
    const headW = head ? world(head.worldPosition) : undefined;
    const spine = actor.bones?.[Index.spine];
    const chest = actor.bones?.[Index.chest];
    const neck = actor.bones?.[Index.neck];
    const leftKnee = actor.bones?.[Index.leftLowerLeg];
    const rightKnee = actor.bones?.[Index.rightLowerLeg];
    const crown = rig.sites.get("crown");
    const upper: number = V.distance(shoulder.worldPosition, elbow.worldPosition);
    let band: number | undefined;
    switch (placement.height) {
      case "floor": band = actor.root.position.y; break;
      case "knee":
        band = leftKnee && rightKnee
          ? (world(leftKnee.worldPosition).y + world(rightKnee.worldPosition).y) / 2
          : (actor.root.position.y + hipW.y) / 2;
        break;
      case "hip": band = hipW.y; break;
      case "waist": band = spine ? world(spine.worldPosition).y : elbowW.y; break;
      case "chest": band = chest ? world(chest.worldPosition).y : (elbowW.y + shoulderW.y) / 2; break;
      case "shoulder": band = shoulderW.y; break;
      case "neck": band = neck ? world(neck.worldPosition).y : headW ? (shoulderW.y + headW.y) / 2 : undefined; break;
      case "eye": band = headW?.y; break;
      case "crown": {
        const crownBone = crown ? actor.bones?.[Index[crown.bone]] : undefined;
        band = crown && crownBone
          ? Rigid.prepareCompose(actor.root)(Rigid.prepareCompose(Rigid.bone(crownBone))(crown.frame)).position.y
          : headW?.y;
        break;
      }
      case "overhead": band = headW ? headW.y + upper : undefined; break;
    }
    if (band === undefined) return;
    return { side, band, shoulder: shoulderW,
      reach: upper + V.distance(elbow.worldPosition, wrist.worldPosition) + V.length(site.frame.position) };
  }
  const a = measure(first);
  const b = measure(second);
  if (!a || !b) return;
  const line: Vector = V.subtract(b.shoulder, a.shoulder);
  const horizontal: Vector = { x: line.x, y: 0, z: line.z };
  const length: number = V.length(horizontal);
  if (length <= 0) return;
  const toward: Vector = V.scale(horizontal, 1 / length);
  let rotation: Frame["rotation"];
  if (placement.facing === "up") {
    rotation = Q.prepareAxisAngle(up)(Math.atan2(line.x, line.z) / Q.DEG2RAD);
  } else if (placement.facing === "down") {
    rotation = Rotation.aimPlane(up, forward, V.scale(up, -1), toward, 0);
  } else if (placement.facing === "medial") {
    const inward = V.scale(V.cross(up, toward), a.side === "right" ? 1 : -1);
    rotation = Rotation.aimPlane(up, forward, inward, toward, 0);
  } else {
    rotation = Rotation.aimPlane(up, forward, toward, up, 0);
  }
  const position: Vector = {
    ...V.addScaled(a.shoulder, toward, length * a.reach / (a.reach + b.reach)),
    y: (a.band + b.band) / 2,
  };
  if (surface === "fist") {
    const fist = (side: typeof a.side, ahead: Vector): Frame["rotation"] => Rotation.aimPlane(up, forward, ahead,
      placement.roll === "medial" ? V.scale(V.cross(up, ahead), side === "right" ? 1 : -1) : V.scale(up, -1), 0);
    return [{ position, rotation }, fist(a.side, toward), fist(b.side, V.scale(toward, -1))];
  }
  return [{ position, rotation },
    meetingPalm(rotation, false, a.side, clasp ? context.rigs.get(first.subject) : undefined),
    meetingPalm(rotation, true, b.side, clasp ? context.rigs.get(second.subject) : undefined)];
}
