import type { IAutoMovieModelShapeTorus } from "@automovie/interface";

import { roundSegments } from "./roundSegments";
import { sinBinary64, tanBinary64 } from "../binary64/binary64Operations";

/** The straight bars of a coil and what length of rope they take. */
export function torusPlan(shape: IAutoMovieModelShapeTorus): {
  count: number; turns: number; chord: number; length: number;
} {
  const { radius, tube, arc, sides, round, winds } = shape;
  const degrees = arc ? arc.to - arc.from : 360;
  const turns = winds?.turns ?? 1;
  if (
    !(radius > tube) ||
    !(tube > 0) ||
    !Number.isFinite(radius) ||
    !Number.isFinite(tube) ||
    (arc && (!Number.isFinite(arc.from) || !Number.isFinite(arc.to))) ||
    !(degrees > 0) ||
    degrees > 360 ||
    (winds && (degrees !== 360 || !(winds.length > 0) || !Number.isFinite(winds.length))) ||
    (sides !== undefined &&
      (round ||
      !Number.isSafeInteger(sides) ||
      sides < 3))
  )
    throw new RangeError("A coil takes whole circles and a round or polygonal bar");
  const angle = degrees * (Math.PI / 180);
  const count = shape.segments ??
    roundSegments(radius, degrees, { from: arc?.from ?? 0, touch: shape.radii });
  if (count <= 0 || !Number.isSafeInteger(count) || turns < 1 || !Number.isSafeInteger(turns) ||
    count * turns > 0xffffffff || degrees / count >= 180) throw new RangeError("Invalid ring resolution or turns");
  // Two n-gon caps and n quadrilaterals emit 4n - 4 flat triangles with three XYZ corners each.
  const barSides: number = sides ?? Math.max(8, roundSegments(tube, 360));
  if (
    count * turns > MAX_COIL_BARS ||
    count * turns * (4 * barSides - 4) * 9 > 0xffffffff
  )
    throw new RangeError("The coil exceeds mesh coordinate capacity");
  const half = angle / (2 * count);
  const chord = 2 *
    radius *
    (shape.radii === "face" ? tanBinary64(half) : sinBinary64(half));
  const length = count * turns * chord;
  // Own rope length product can overflow binary64.
  if (length <= 0 || length === Infinity)
    throw new RangeError("Unrepresentable rope length");
  return { count, turns, chord, length };
}

/** Upper bound on materialized coil bar/sector cells before allocation. */
const MAX_COIL_BARS: number = 1_000_000;
