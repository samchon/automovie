import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { findRowByPlace } from "./findRowByPlace";
import { mixPoint } from "./mixPoint";
import { resolveSketchPlaces } from "./resolveSketchPlaces";

/** ESTIMATE: the free shaft starts 45% of the way along the proximal phalanx. */
export const DIGIT_EXIT = 1.45;

/** Orient a section by its area vector, independently of the hand or foot pose. */
export function readDigitSection(sketch: IHumanSkinSketch, mirror: boolean, place: number = DIGIT_EXIT) {
  const at = findRowByPlace(resolveSketchPlaces(sketch), place);
  const i = Math.floor(at);
  const row = sketch.rows[i]!.map((p, j): AutoMovieVector3Tuple => {
    const q = i === at ? p : mixPoint(p, sketch.rows[i + 1]![j]!, at - i);
    return mirror ? [-q[0], q[1], q[2]] : q;
  });
  const center = V.scale(V.sum(...row), 1 / row.length);
  const area: AutoMovieVector3Tuple = [0, 0, 0];
  for (let j = 2; j < row.length; ++j) {
    const face = V.cross(V.sub(row[j - 1]!, row[0]!), V.sub(row[j]!, row[0]!));
    area[0] += face[0];
    area[1] += face[1];
    area[2] += face[2];
  }
  return { row, center, axis: V.unit(area) };
}

/** The facing supports and the centre of their transverse clearance. */
export function readHumanWeb(a: ReturnType<typeof readDigitSection>, b: ReturnType<typeof readDigitSection>) {
  const delta = V.sub(b.center, a.center);
  const along = a.axis && b.axis
    ? V.unit(V.dot(a.axis, b.axis) < 0 ? V.sub(a.axis, b.axis) : V.add(a.axis, b.axis))
    : a.axis ?? b.axis;
  const across = V.unit(along ? V.sub(delta, V.scale(along, V.dot(delta, along))) : delta);
  if (!across) return undefined;
  let left = -Infinity;
  let right = Infinity;
  for (const p of a.row) left = Math.max(left, V.dot(p, across));
  for (const p of b.row) right = Math.min(right, V.dot(p, across));
  const center = mixPoint(a.center, b.center, 0.5);
  const point = V.add(center, V.scale(across, (left + right) / 2 - V.dot(center, across)));
  return { point, across, gap: right - left };
}
