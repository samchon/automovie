import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";
import type { ITraceCircle } from "./ITraceCircle";

type Circle = Extract<Extract<IHumanAction.Part, { type: "traceAlong" }>["props"]["path"], { type: "circle" }>;

/**
 * Measure a declared circle: its radius, from an opening or from the body where
 * it is not a number, and the angle of the point nearest the performer.
 *
 * @param centre The frame of the path where the circle begins.
 */
export function traceCircle(
  context: IGoalContext,
  { performer, action }: Reader.IAction,
  { radius: declared, start }: Circle,
  centre: Frame,
  instant: Reader.IInstant,
  owner: Reader.ISubject,
): Result<ITraceCircle, Finding, null> {
  let radius: number | undefined;
  if (typeof declared === "number") radius = declared;
  else if ("site" in declared) {
    const { entity, site } = declared.site;
    const opening = context.props.participants?.get(entity ?? performer)?.affordances?.find(({ id }) => id === site);
    radius = opening?.radius ?? (opening?.aperture === undefined ? undefined : opening.aperture / 2);
    if (radius === undefined) return motionFailure("motion.trace", "reference", site, "an opening with a measured radius",
      "The circle takes its radius from a site that has none.", [action, "path", "radius"]);
  } else {
    const root = { type: "world", transform: owner.root } as const;
    const out = goalFrame(context, { type: "proportional", of: root, x: declared }, instant, owner);
    if (!out.success) return out;
    radius = V.distance(out.value.position, owner.root.position);
  }
  if (radius <= 0 || radius === Infinity) return motionFailure("motion.trace", "range", radius,
    "a positive radius in metres", "The circle has no extent.", [action, "path", "radius"]);
  if (typeof start === "number") return { success: true, value: { radius, angle: start * Q.DEG2RAD } };
  const near = Rigid.prepareLocalPoint(centre)(owner.root.position);
  // Right over the centre every point is as near as any other, so the circle starts on +X.
  return { success: true, value: { radius, angle: Math.atan2(near.z, near.x) } };
}
