import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import { anchorFrame } from "./anchorFrame";
import { findRelation } from "./findRelation";
import { missingRelation } from "./missingRelation";
import { nameStatement } from "./nameStatement";
import { pointSurface } from "./pointSurface";
import { prepareTrack } from "./prepareTrack";
import { seeRound } from "./seeRound";
import { sourceOpen } from "./sourceOpen";
import { sourceRound } from "./sourceRound";
import { sourceWay } from "./sourceWay";

/**
 * How far the surfaces of a relation have slid on each other since it began, or how fast
 * they slide.
 *
 * Where two flat patches meet, every material corner of the smaller contact patch moves at
 * `v_origin + p_x * e'_x + p_y * e'_y + p_z * e'_z` in the opposing contact frame, so the
 * instantaneous tangential slip speed is the maximum over the patch corners (convexity ensures
 * the maximum across the patch is attained at a vertex). Where neither side carries a patch,
 * the origin tangential speed is measured. A round surface may roll, so `sourceRound` reads
 * the speeds at the point of touch that follows from its shape.
 *
 * @param resolution Metres to which the whole way is asked.
 * @param shortest Seconds below which nothing is halved.
 */
export function sourceSlip(
  context: IMeasureContext,
  statement: number,
  order: 0 | 1,
  unit: AutoMovieStagingUnit,
  interval: IAutoMovieMotionInterval,
  resolution: number,
  shortest: number,
): IMeasureSource {
  const relation = findRelation(context, statement);
  if (!relation)
    return sourceOpen(unit, `relation ${nameStatement(context.staging.statements[statement]!.address)}`);
  const whole: IAutoMovieMotionInterval = {
    start: relation.interval.start,
    end: Math.min(relation.interval.end, interval.end),
  };
  const absent: Parameters<typeof sourceWay>[0]["absent"] = (second, side) =>
    missingRelation(relation, second, side);
  const { statement: declared } = context.staging.statements[statement]!;
  if (declared.type === "relation" && declared.meet === "surfaces") {
    const pair = seeRound(context, relation.a, relation.b);
    if (pair !== null && "type" in pair)
      return { unit, cuts: [], enclose: () => pair, read: () => pair };
    if (pair !== null)
      return sourceRound(context, pair, absent, "length", order, unit, whole, resolution, shortest);
  }
  const patchA = patchPointsOf(context, relation.a);
  const patchB = patchPointsOf(context, relation.b);
  const selectedPatch =
    patchA !== null && (patchB === null || patchA.radius < patchB.radius)
      ? { swapped: true as const, points: patchA.points }
      : patchB !== null
        ? { swapped: false as const, points: patchB.points }
        : null;
  const corners: readonly IAutoMovieVector3[] | null = selectedPatch?.points ?? null;
  const track: ITrack = selectedPatch?.swapped
    ? prepareTrack(context, relation.b, relation.a, whole)
    : prepareTrack(context, relation.a, relation.b, whole);
  return sourceWay({
    speed: (second, side) => {
      const end: ITrackEnd | IMeasureOpen = track.read(second, side);
      if ("type" in end) return end;
      const vx0: number = end.placeRate[0]!;
      const vz0: number = end.placeRate[2]!;
      if (corners === null) return AutoMovieGeometryMath.hypot(vx0, vz0);
      const axx: number = end.axesRate[0]!;
      const axz: number = end.axesRate[2]!;
      const ayx: number = end.axesRate[3]!;
      const ayz: number = end.axesRate[5]!;
      const azx: number = end.axesRate[6]!;
      const azz: number = end.axesRate[8]!;
      if (
        axx === 0 && axz === 0 &&
        ayx === 0 && ayz === 0 &&
        azx === 0 && azz === 0
      )
        return AutoMovieGeometryMath.hypot(vx0, vz0);
      let peak: number = 0;
      for (let i: number = 0; i < corners.length; ++i) {
        const { x, y, z } = corners[i]!;
        const vx: number = vx0 + x * axx + y * ayx + z * azx;
        const vz: number = vz0 + x * axz + y * ayz + z * azz;
        const s: number = AutoMovieGeometryMath.hypot(vx, vz);
        if (s > peak) peak = s;
      }
      return peak;
    },
    absent,
    order,
    unit,
    begun: whole.start,
    ended: whole.end,
    edges: track.cuts,
    resolution,
    shortest,
  });
}

function patchPointsOf(
  context: IMeasureContext,
  frame: IAutoMovieResolvedFrame,
): { readonly points: readonly IAutoMovieVector3[]; readonly radius: number } | null {
  const fixed = anchorFrame(frame);
  if (fixed === null || fixed.body < 0 || fixed.site < 0) return null;
  const rig = context.staging.bodies[fixed.body]?.rig;
  if (rig === undefined) return null;
  const surface = pointSurface(rig, fixed);
  if (surface === null || !surface.flat || surface.points.length === 0) return null;
  let radius: number = 0;
  for (let i: number = 0; i < surface.points.length; ++i) {
    const { x, y, z } = surface.points[i]!;
    const r: number = AutoMovieGeometryMath.hypot(x, y, z);
    if (r > radius) radius = r;
  }
  return { points: surface.points, radius };
}
