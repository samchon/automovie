import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceFeature } from "./ISurfaceFeature";
import type { ISurfaceForm } from "./ISurfaceForm";
import { SURFACE_DRIFT_ANGLE } from "./SURFACE_DRIFT_ANGLE";

/**
 * Tell the shape of a surface right around one place in the plane of touch from the features of all its parts.
 *
 * Faces that together lie all around the place are flat, however they are cut. Edges that go on from
 * each other are one edge. A border of either one that no other part continues is a ridge.
 *
 * @param near Metres within which a corner or a border lies at the place.
 */
export function formSurface(
  features: readonly ISurfaceFeature[],
  u: number,
  v: number,
  near: number,
): ISurfaceForm {
  /** Start and width of the part of the circle that each face covers. */
  const arcs: [number, number][] = [];
  /** Directions in which edges leave the place. */
  const rays: [number, number][] = [];
  const thin: { readonly feature: ISurfaceFeature; readonly offset: [number, number]; readonly edge: boolean }[] = [];
  let whole: boolean = false;
  let tilt: number = Infinity;
  for (const feature of features) {
    const { points, box } = feature;
    if (u < box[0] - near || v < box[1] - near || u > box[2] + near || v > box[3] + near) continue;
    if (points.length === 2) {
      const offset: [number, number] = [points[0]! - u, points[1]! - v];
      if (hypotBinary64(offset[0], offset[1]) <= near) thin.push({ feature, offset, edge: false });
    } else if (points.length === 4) {
      let du: number = points[2]! - points[0]!, dv: number = points[3]! - points[1]!;
      const long: number = hypotBinary64(du, dv);
      du /= long;
      dv /= long;
      const pu: number = u - points[0]!, pv: number = v - points[1]!;
      const along: number = pu * du + pv * dv, aside: number = pv * du - pu * dv;
      if (Math.abs(aside) > near || along < -near || along > long + near) continue;
      if (long <= 2 * near) return bare("ridge");
      if (along < long - near) rays.push([du, dv]);
      if (along > near) rays.push([-du, -dv]);
      thin.push({ feature, offset: [aside * dv, -aside * du], edge: true });
    } else {
      const arc: [number, number] | "whole" | "small" | null = cover(points);
      if (arc === null) continue;
      if (arc === "small") return bare("ridge");
      tilt = Math.min(tilt, feature.tilt);
      if (arc === "whole") whole = true;
      else arcs.push(arc);
    }
  }
  if (whole || (arcs.length > 0 && closes())) return { ...bare("flat"), tilt };
  if (arcs.length > 0) return bare("ridge");
  const [first] = thin;
  if (!first) return bare("none");
  // Two rounded parts that support the same place each lead it their own way.
  const { bend, lean, sway } = first.feature;
  if (thin.some(({ feature: { bend: other } }) => other.uu !== bend.uu || other.uv !== bend.uv || other.vv !== bend.vv))
    return bare("ridge");
  if (rays.length === 0) return { type: "corner", direction: [0, 0], offset: first.offset, bend, lean, sway, tilt: 0 };
  const [du, dv] = rays[0]!;
  let ahead: boolean = false, behind: boolean = false;
  for (const [eu, ev] of rays) {
    if (Math.abs(du * ev - dv * eu) > SURFACE_DRIFT_ANGLE) return bare("ridge");
    if (du * eu + dv * ev > 0) ahead = true;
    else behind = true;
  }
  if (!ahead || !behind) return bare("ridge");
  const edges = thin.filter(({ edge }) => edge);
  return {
    type: "edge",
    direction: [du, dv],
    offset: edges[0]!.offset,
    bend,
    lean,
    sway,
    tilt: edges.reduce((least, { feature }) => Math.min(least, feature.tilt), Infinity),
  };

  /** What a face covers around the place, `small` where it is no larger than the tolerance, or `null` for nothing. */
  function cover(points: Float64Array): [number, number] | "whole" | "small" | null {
    const borders: number[] = [];
    for (let i: number = 0; i < points.length; i += 2) {
      const [du, dv]: readonly [number, number] = sideOf(points, i);
      const long: number = hypotBinary64(du, dv);
      if (long === 0) continue;
      const inside: number = (du * (v - points[i + 1]!) - dv * (u - points[i]!)) / long;
      if (inside < -near) return null;
      if (inside <= near) borders.push(i);
    }
    if (borders.length === 0) return "whole";
    if (borders.length > 2) return "small";
    const [one, two]: readonly [number, number] = [borders[0]!, borders[borders.length - 1]!];
    const from: number = angleOf(points, one), to: number = angleOf(points, two);
    if (one === two) return [from, Math.PI];
    // The face lies to the left of both borders, from the one that leaves the corner to the one that enters it.
    const turn: number = wrap(to - from);
    return turn < Math.PI ? [to, Math.PI - turn] : [from, turn - Math.PI];
  }

  /** Whether the arcs go once around without a hole. */
  function closes(): boolean {
    arcs.sort((a, b) => a[0] - b[0]);
    let end: number = arcs[0]![0];
    for (const [start, width] of arcs) {
      if (start > end + SURFACE_DRIFT_ANGLE) {
        // An arc that starts late may still end over the beginning.
        if (!arcs.some(([other, wide]) => other + wide - 2 * Math.PI >= start - SURFACE_DRIFT_ANGLE)) return false;
      }
      end = Math.max(end, start + width);
    }
    return end >= arcs[0]![0] + 2 * Math.PI - SURFACE_DRIFT_ANGLE;
  }
}

function sideOf(points: Float64Array, i: number): [number, number] {
  const j: number = i + 2 < points.length ? i + 2 : 0;
  return [points[j]! - points[i]!, points[j + 1]! - points[i + 1]!];
}

function angleOf(points: Float64Array, i: number): number {
  const [du, dv]: readonly [number, number] = sideOf(points, i);
  return wrap(atan2Binary64(dv, du));
}

/** Take an angle from `-2π` to `2π` into one turn from 0. */
function wrap(angle: number): number {
  return angle < 0 ? angle + 2 * Math.PI : angle;
}

/** A form without a line, a bend or a bound. */
function bare(type: ISurfaceForm["type"]): ISurfaceForm {
  return {
    type,
    direction: [0, 0],
    offset: [0, 0],
    bend: { uu: 0, uv: 0, vv: 0 },
    lean: 1,
    sway: 0,
    tilt: 0,
  };
}
