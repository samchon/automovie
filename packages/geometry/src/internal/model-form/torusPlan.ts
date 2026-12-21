import type { IAutoMovieModelShapeTorus } from "@automovie/interface";

import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";

/** Invert the sagitta 2r sin²(step / 4), avoiding subtraction near a straight chord. */
export function torusPlan(shape: IAutoMovieModelShapeTorus): {
  count: number; turns: number; chord: number; length: number;
} {
  const { radius, tube, arc, sides, round, winds } = shape;
  const degrees = arc ? arc.to - arc.from : 360;
  const turns = winds?.turns ?? 1;
  if (radius <= tube || tube <= 0 || degrees <= 0 || degrees > 360 ||
    (winds && (degrees !== 360 || winds.length <= 0)) ||
    (sides !== undefined && (round || !Number.isSafeInteger(sides) || sides < 3)))
    throw new RangeError("A coil takes whole circles and a round or polygonal bar");
  const angle = degrees * (Math.PI / 180);
  // For a tangent polygon the corresponding corner error is r(sec(step / 2) - 1).
  const base = shape.radii === "face" ? radius + FILM_REFINEMENT : radius;
  const step = 4 * Math.asin(Math.sqrt(Math.min(0.5, FILM_REFINEMENT / (2 * base))));
  const multiple = degrees === 360 ? 4 : 1;
  const count = shape.segments ?? multiple * Math.max(1, Math.ceil(angle / (multiple * step)),
    Math.floor(angle / (multiple * Math.PI)) + 1);
  if (count <= 0 || !Number.isSafeInteger(count) || turns < 1 || !Number.isSafeInteger(turns) ||
    count * turns > 0xffffffff || degrees / count >= 180) throw new RangeError("Invalid ring resolution or turns");
  // Two n-gon caps and n quadrilaterals emit 4n - 4 flat triangles with three XYZ corners each.
  if (sides !== undefined && count * turns * (4 * sides - 4) * 9 > 0xffffffff)
    throw new RangeError("The coil exceeds mesh coordinate capacity");
  const half = angle / (2 * count);
  const chord = 2 * radius * (shape.radii === "face" ? Math.tan(half) : Math.sin(half));
  const length = count * turns * chord;
  // Own rope length product can overflow binary64.
  if (length <= 0 || length === Infinity) throw new RangeError("Unrepresentable rope length");
  return { count, turns, chord, length };
}
