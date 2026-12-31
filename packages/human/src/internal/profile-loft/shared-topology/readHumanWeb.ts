import { AutoMovieGeometrySolidVector } from "@automovie/geometry";

import { mixPoint } from "./mixPoint";
import { readDigitSection } from "./readDigitSection";

/** The facing supports and the centre of their transverse clearance. */
export function readHumanWeb(a: ReturnType<typeof readDigitSection>, b: ReturnType<typeof readDigitSection>) {
  const delta = AutoMovieGeometrySolidVector.sub(b.center, a.center);
  const along = a.axis && b.axis
    ? AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.dot(a.axis, b.axis) < 0 ? AutoMovieGeometrySolidVector.sub(a.axis, b.axis) : AutoMovieGeometrySolidVector.add(a.axis, b.axis))
    : a.axis ?? b.axis;
  const across = AutoMovieGeometrySolidVector.unit(along ? AutoMovieGeometrySolidVector.sub(delta, AutoMovieGeometrySolidVector.scale(along, AutoMovieGeometrySolidVector.dot(delta, along))) : delta);
  if (!across) return undefined;
  let left = -Infinity;
  let right = Infinity;
  for (const p of a.row) left = Math.max(left, AutoMovieGeometrySolidVector.dot(p, across));
  for (const p of b.row) right = Math.min(right, AutoMovieGeometrySolidVector.dot(p, across));
  const center = mixPoint(a.center, b.center, 0.5);
  const point = AutoMovieGeometrySolidVector.add(center, AutoMovieGeometrySolidVector.scale(across, (left + right) / 2 - AutoMovieGeometrySolidVector.dot(center, across)));
  return { point, across, gap: right - left };
}
