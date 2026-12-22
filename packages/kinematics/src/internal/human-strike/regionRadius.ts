import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { partSpan } from "./partSpan";

/**
 * How far a blow may land from the point of a body region and still lie before
 * the struck segment, metres.
 *
 * It is half the least width of the segment's solids in the region's tangent
 * plane.
 *
 * @returns `Infinity` for a target that is no body region, null for a region
 *   without solids.
 */
export function regionRadius(
  context: Pick<IGoalContext, "actors" | "rigs">,
  target: Target,
  performer: string,
): number | null {
  if (target.type === "offset" || target.type === "turn") return regionRadius(context, target.of, performer);
  let entity: string;
  let name: string;
  if (target.type === "surfacePatch") {
    if ("type" in target.of) return regionRadius(context, target.of, performer);
    if (target.of.kind !== "person") return Infinity;
    entity = target.of.subject ?? performer;
    name = target.of.region;
  } else if (target.type === "site") {
    entity = target.entity ?? performer;
    name = target.site;
  } else return Infinity;
  if (!context.actors.has(entity)) return Infinity;
  const rig = context.rigs.get(entity);
  const site = rig?.sites.get(name);
  if (!site) return null;
  const across: number | null = partSpan(rig, site.bone, Q.rotateVector(site.frame.rotation, { x: 1, y: 0, z: 0 }));
  const along: number | null = partSpan(rig, site.bone, Q.rotateVector(site.frame.rotation, { x: 0, y: 0, z: 1 }));
  return across === null || along === null ? null : Math.min(across, along) / 2;
}
