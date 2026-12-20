import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTargetMeeting as Meeting,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGoalContext } from "./IGoalContext";
import { handSite } from "./handSite";

/** The low five meets halfway between hip levels. Both hands use the same
 * fraction of their measured reach along the line between the performers.
 * The initiator presents an upward palm, the responder strikes downward.
 */
export function lowFive(
  context: IGoalContext, start: number, first: Meeting["meeting"]["roles"][number],
  second: Meeting["meeting"]["roles"][number],
): Frame | undefined {
  function reach({ subject, side }: typeof first) {
    if (typeof side !== "string") return;
    const actor = context.base(subject, { filmSecond: start });
    const palm = context.rigs.get(subject)?.sites.get(handSite(side));
    const shoulder = actor?.bones?.[Index[`${side}UpperArm`]];
    const elbow = actor?.bones?.[Index[`${side}LowerArm`]];
    const wrist = actor?.bones?.[Index[`${side}Hand`]];
    const hips = actor?.bones?.[Index.hips];
    if (!actor || !palm || !shoulder || !elbow || !wrist || !hips) return;
    const world = Rigid.preparePoint(actor.root);
    const span = V.distance(shoulder.worldPosition, elbow.worldPosition) +
      V.distance(elbow.worldPosition, wrist.worldPosition) + V.length(palm.frame.position);
    return { span, hip: world(hips.worldPosition), shoulder: world(shoulder.worldPosition) };
  }
  const a = reach(first);
  const b = reach(second);
  if (!a || !b || !(a.span > 0 && b.span > 0) || !Number.isFinite(a.span + b.span)) return;
  const position = V.prepareLerp(a.shoulder, b.shoulder)(a.span / (a.span + b.span));
  position.y = (a.hip.y + b.hip.y) / 2;
  const line = V.subtract(b.shoulder, a.shoulder);
  if (!line.x && !line.z) return;
  const rotation = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(Math.atan2(line.x, line.z) / Q.DEG2RAD);
  return { position, rotation };
}
