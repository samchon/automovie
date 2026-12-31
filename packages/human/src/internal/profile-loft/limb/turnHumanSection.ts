import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";

/** Resolve the direction round a section in degrees. Integer bearings come from the tape. */
export function turnHumanSection(direction: number): { readonly cos: number; readonly sin: number } {
  if (direction >= 0 && direction < 360 && Number.isInteger(direction))
    return HUMAN_TAPE_DIRECTIONS[direction]!;
  if (!Number.isFinite(direction) || Math.abs(direction) > 360) {
    const angle = direction * Math.PI / 180;
    return { cos: AutoMovieGeometryMath.cos(angle), sin: AutoMovieGeometryMath.sin(angle) };
  }
  const degree: number = Math.round(direction);
  const { cos, sin } = HUMAN_TAPE_DIRECTIONS[(degree + 360) % 360]!;
  // Rotate by at most half a degree. The first omitted terms are
  // bounded by (π/360)^8 / 8! and (π/360)^9 / 9!, both below 1e-20.
  const h = (direction - degree) * (Math.PI / 180);
  const x = h * h;
  const c = 1 - x * (1 / 2 - x * (1 / 24 - x / 720));
  const s = h * (1 - x * (1 / 6 - x * (1 / 120 - x / 5040)));
  return { cos: cos * c - sin * s, sin: sin * c + cos * s };
}
