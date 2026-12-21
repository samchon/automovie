import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTargetMeeting as Meeting,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGoalContext } from "./IGoalContext";
import { handSite } from "./handSite";

const up = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: 1 };

/** Place an unplaced two-hand meeting on the line between the participants at
 * the same share of each measured arm reach and the kind's measured height band.
 */
export function placeMeeting(
  context: IGoalContext,
  start: number,
  kind: Extract<IAutoMovieMotionHumanMeeting.Kind, "highFive" | "lowFive" | "handshake" | "fistBump" | "toast">,
  first: Meeting["meeting"]["roles"][number],
  second: Meeting["meeting"]["roles"][number],
): Frame | undefined {
  const surface = kind === "fistBump" || kind === "toast" ? "fist" : "palm";
  function reach({ subject, side }: typeof first) {
    if (typeof side !== "string") return;
    const actor = context.base(subject, { filmSecond: start });
    const site = context.rigs.get(subject)?.sites.get(handSite(side, surface));
    const shoulder = actor?.bones?.[Index[`${side}UpperArm`]];
    const elbow = actor?.bones?.[Index[`${side}LowerArm`]];
    const wrist = actor?.bones?.[Index[`${side}Hand`]];
    const hips = actor?.bones?.[Index.hips];
    const head = actor?.bones?.[Index.head];
    if (!actor || !site || !shoulder || !elbow || !wrist || !hips) return;
    const world = Rigid.preparePoint(actor.root);
    const span = V.distance(shoulder.worldPosition, elbow.worldPosition) +
      V.distance(elbow.worldPosition, wrist.worldPosition) + V.length(site.frame.position);
    return {
      span,
      hip: world(hips.worldPosition),
      elbow: world(elbow.worldPosition),
      shoulder: world(shoulder.worldPosition),
      head: head ? world(head.worldPosition) : undefined,
    };
  }
  const a = reach(first);
  const b = reach(second);
  if (!a || !b || !(a.span > 0 && b.span > 0) || !Number.isFinite(a.span + b.span)) return;
  const line = V.subtract(b.shoulder, a.shoulder);
  const horizontal = { x: line.x, y: 0, z: line.z };
  const hLen = V.length(horizontal);
  if (!(hLen > 0)) return;
  const toward = V.scale(horizontal, 1 / hLen);
  const position = V.prepareLerp(a.shoulder, b.shoulder)(a.span / (a.span + b.span));
  if (kind === "lowFive") {
    position.y = (a.hip.y + b.hip.y) / 2;
    const rotation = Q.prepareAxisAngle(up)(Math.atan2(line.x, line.z) / Q.DEG2RAD);
    return { position, rotation };
  }
  if (kind === "handshake") {
    position.y = (a.elbow.y + b.elbow.y) / 2;
    const inward = V.scale(V.cross(up, toward), first.side === "right" ? 1 : -1);
    return { position, rotation: Rotation.aimPlane(up, forward, inward, toward, 0) };
  }
  if (kind === "fistBump" || kind === "toast") {
    position.y = ((a.elbow.y + a.shoulder.y) + (b.elbow.y + b.shoulder.y)) / 4;
    return { position, rotation: Q.identity() };
  }
  if (!a.head || !b.head) return;
  let y = (a.head.y + b.head.y) / 2;
  for (const r of [a, b]) {
    const dx = position.x - r.shoulder.x;
    const dz = position.z - r.shoulder.z;
    const horizSq = dx * dx + dz * dz;
    const usable = 0.95 * r.span;
    if (horizSq >= usable * usable) return;
    y = Math.min(y, r.shoulder.y + Math.sqrt(usable * usable - horizSq));
  }
  position.y = y;
  return { position, rotation: Rotation.aimPlane(up, forward, toward, up, 0) };
}
