import {
  AutoMovieGeometryPhysicalShapeRay as Ray,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { MeetingFrames } from "./MeetingFrames";
import { prepareReach } from "./prepareReach";

interface IBrace {
  arm: IGoalTrack;
  contact?: Reader.IContact;
}

/** Resolve the skin once in the thigh frame and follow it throughout the hold. */
export function prepareThighBrace(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "bearingBear" }>["props"],
): IAutoMovieResult<IBrace, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { target, effector, start, end } = props;
  if (target.type !== "place" || target.name !== "aboveKnee" || !target.side || target.normal === "up" ||
      effector.type !== "hand" || effector.side !== target.side || (effector.surface ?? "palm") !== "palm" ||
      props.replaces?.length || props.load || props.margin || props.recourse?.length ||
      (props.shape && props.shape !== "flat") || !end)
    return motionFailure("motion.bear", "service", action, "a timed flat palm on its own thigh",
      "This bearing requires a different support or body solve.", [action]);
  const side = target.side;
  const link = `${side}UpperLeg` as const;
  const rig = context.rigs.get(performer);
  const hand = rig?.measures?.get("hand");
  const knee = rig?.skeleton?.bones.find((bone) => bone.bone === `${side}LowerLeg` && bone.parent === link);
  const shapes = (rig?.geometry ?? rig?.segments)?.segments.find((segment) => segment.bone === link)?.shapes;
  if (!hand || !knee || !shapes?.length)
    return motionFailure("motion.bear", "reference", link, "a measured hand and thigh",
      "The knee, thigh colliders or hand length are missing.", [action, link]);
  // aae68a6b2c^ prepareHumanFrameAboveKnee and preparePointHumanLink.
  // Cast from the front support plane along local -Z to the thigh axis.
  const axis: Vector = knee.rest.translation;
  const length: number = V.length(axis);
  const up: Vector = { x: 0, y: 1, z: 0 };
  const front: Vector = { x: 0, y: 0, z: 1 };
  const origin: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
  const point: Vector = V.scale(axis, 1 - hand / (2 * length));
  let top: number = -Infinity;
  const fields = shapes.map((shape) => {
    top = Math.max(top, Physics.preparePhysicalShapeSpan(shape)(origin, front)[1]);
    return Physics.preparePhysicalShapeSegmentDistance(shape)(origin);
  });
  const hit = length >= hand / 2 && top > point.z && Number.isFinite(top)
    ? Ray.cast((p) => {
      let distance: number = Infinity;
      for (const field of fields) distance = Math.min(distance, field(p, p));
      return { distance };
    }, { ...point, z: top }, V.scale(front, -1), top - point.z) : undefined;
  if (!hit || !(V.length(V.cross(hit.normal, axis)) > 0))
    return motionFailure("motion.bear", "base", link, "a front surface above the knee",
      "No thigh skin frame was found at half a hand length above the knee.", [action, link]);
  const transform: Frame = { position: hit.point, rotation: Rotation.aimPlane(up, front, hit.normal, axis, 0) };
  const arm = prepareReach(context, meetings, row, {
    side, back: "end", elbow: props.elbow, stages: [{ type: "goal", start, end, touch: true, goal: {
      effector, align: props.align ?? "contact", track: "live",
      target: { type: "offset", of: { type: "link", link }, transform },
    } }],
  });
  if (!arm.success) return arm;
  const from: number = row.instants.find((item) => item.name === start)!.filmSecond;
  const to: number = Math.min(row.interval.end, row.instants.find((item) => item.name === end)!.filmSecond);
  return { success: true, value: { arm: arm.value, contact: from < to ? {
    performer, action, counterpart: performer, part: `${side}Hand`, kind: "bear", start: from, end: to,
    support: { kind: "person", subject: performer, type: "bone", bone: link },
  } : undefined } };
}
