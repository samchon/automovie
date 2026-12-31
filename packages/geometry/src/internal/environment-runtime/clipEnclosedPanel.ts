import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { addScaled, dot, normalize, scale, subtract } from "../vectors/vector3";
import { faceRectangle } from "./faceRectangle";
import { measureFaceArea3d } from "./measureFaceArea3d";

/**
 * The straight approach to an opening loses the panel's projection along
 * the wall normal. Light meets the actual posed panel, possibly beyond the
 * threshold. Keep the two polygons in their respective planes.
 */
export function clipEnclosedPanel(
  points: readonly IAutoMovieVector3[],
  stated: IAutoMovieVector3 | undefined,
  wallNormal: IAutoMovieVector3,
  origin: IAutoMovieVector3,
  width: number,
  height: number,
): { normal: IAutoMovieVector3; pieces: IAutoMovieVector3[][]; gaps: IAutoMovieVector3[][] } | null {
  if (points.length < 3) return null;
  const axis = { x: wallNormal.z, y: 0, z: -wallNormal.x };
  const up = { x: 0, y: 1, z: 0 };
  let normal = normalize({
    x: measureFaceArea3d(points, { x: 1, y: 0, z: 0 }),
    y: measureFaceArea3d(points, up),
    z: measureFaceArea3d(points, { x: 0, y: 0, z: 1 }),
  });
  if (!dot(normal, normal) || (stated && Math.abs(dot(normalize(stated), normal)) < 1 - weldDistance(1)))
    return null;
  if (dot(normal, wallNormal) < 0) normal = scale(normal, -1);
  const depth = dot(normal, wallNormal);
  const tolerance = weldDistance(Math.max(width, height));
  const local = points.map((p) => subtract(p, origin));
  const base = local[0]!;
  if (local.some((p) => Math.abs(dot(normal, subtract(p, base))) > tolerance)) return null;
  const depths = local.map((p) => dot(p, wallNormal));
  // No hinge or jamb connects a detached panel to this wall.
  if (Math.min(...depths) > tolerance || Math.max(...depths) < -tolerance) return null;
  const wallPoint = ({ x, y }: IAutoMovieVector2): IAutoMovieVector3 => addScaled(addScaled(origin, axis, x), up, y);
  const snap = (v: number, span: number) =>
    Math.abs(v) <= tolerance ? 0 : Math.abs(v - span) <= tolerance ? span : v;
  const polygon = local.map((p) => ({ x: snap(dot(p, axis), width), y: snap(p.y, height) }));
  const strip = (left: number, right: number): IAutoMovieVector2[] => [
    { x: left, y: 0 }, { x: right, y: 0 }, { x: right, y: height }, { x: left, y: height },
  ];
  const wall = strip(0, width);
  if (depth <= weldDistance(1)) {
    // Seen edge-on the leaf is a segment. Clip its material in its own plane
    // and separate the two approaches at that segment without dividing by depth.
    const along = dot(normal, axis);
    const across = (p: IAutoMovieVector2) => along * p.x + normal.y * p.y;
    const section = polygon.map((p, i) => ({ x: depths[i]!, y: normal.y * p.x - along * p.y }));
    if (planarRingFailure(section, "Panel")) return null;
    let leaf = local;
    for (const distance of [
      (p: IAutoMovieVector3) => dot(p, axis), (p: IAutoMovieVector3) => width - dot(p, axis),
      (p: IAutoMovieVector3) => p.y, (p: IAutoMovieVector3) => height - p.y,
    ]) {
      leaf = clipPlanarPolygonEdge(leaf, distance, -tolerance, (a, b, da, db) =>
        addScaled(a, subtract(b, a), (da + tolerance) / (da - db)));
    }
    if (leaf.length < 3) return { normal, pieces: [], gaps: [wall.map(wallPoint)] };
    const value = across(polygon[0]!);
    const gaps = [1, -1].flatMap((sign) => {
      const ring = clipPlanarPolygonEdge(wall, (p) => sign * (across(p) - value), 0, (a, b, da, db) => {
        if (!da || !db) return undefined;
        const t = da / (da - db);
        return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
      });
      return measurePlanarArea(ring) ? [ring.map(wallPoint)] : [];
    });
    return { normal, pieces: [leaf.map((p) => addScaled(origin, p, 1))], gaps };
  }

  const onPanel = (p: IAutoMovieVector2): IAutoMovieVector3 => {
    const flat = wallPoint(p);
    return addScaled(flat, wallNormal, dot(normal, subtract(points[0]!, flat)) / depth);
  };
  const panel = faceRectangle(polygon);
  if (panel.exact && panel.bottom <= 0 && panel.top >= height) {
    const left = Math.min(width, Math.max(0, panel.left));
    const right = Math.min(width, Math.max(0, panel.right));
    return {
      normal, pieces: right > left ? [strip(left, right).map(onPanel)] : [],
      gaps: [...(left > 0 ? [strip(0, left)] : []), ...(right < width ? [strip(right, width)] : [])]
        .map((ring) => ring.map(wallPoint)),
    };
  }
  const covered = combinePlanarRegions([{ outer: wall }], [{ outer: polygon }], "intersection");
  if (!covered.success) return null;
  // Each open side carries one ring. Cut around an interior island at its
  // left and right extrema so the full-height lanes remain independently usable.
  const limits = [0, width];
  if (panel.left > 0 && panel.right < width && panel.bottom > 0 && panel.top < height)
    limits.splice(1, 0, panel.left, panel.right);
  const gaps: IAutoMovieVector3[][] = [];
  for (let i = 1; i < limits.length; ++i) {
    const space = combinePlanarRegions([{ outer: strip(limits[i - 1]!, limits[i]!) }], covered.value, "difference");
    if (!space.success) return null;
    for (const gap of space.value) {
      if (gap.holes?.length) return null;
      gaps.push(gap.outer.map(wallPoint));
    }
  }
  return { normal, pieces: covered.value.map((piece) => piece.outer.map(onPanel)), gaps };
}
