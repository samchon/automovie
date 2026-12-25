import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLidOpening } from "./IHumanLidOpening";

/** Tear film between the eyeball and its hollow, in millimetres. */
const FILM: number = 0.2;
/** Finest cell, in millimetres. The edge that the hollow cuts into the lids and their corner follows its facets, and one of this size lies a hundredth off the ball. */
const DETAIL: number = 1;
/** Sketches from the back to the front, in degrees over the middle, and the points of each. */
const LEVELS: readonly number[] = [-60, -30, 0, 20, 32, 42, 51, 60, 69, 79];
const POINTS: number = 32;

/**
 * Draw the hollow of the left eyeball. The eyeball has equatorial radius
 * `radius` and axial semi-axis `axial`, and the sac under the lids reaches past
 * its outer side to the corner of the opening. There the hollow follows the
 * shell on which the back edges of the lids lie. Its inner side ends at the
 * globe, for the lids meet over that corner.
 */
export function drawHumanEyePocket({ eye: [left, up, ahead], radius: globe, axial, middle, half, shell, cornea }: IHumanLidOpening): AutoMovieGeometryLoftAssembly.ISketch {
  const radius: number = globe + FILM;
  const axialRadius: number = axial + FILM;
  const outside: number = Math.max(radius, middle[0] + half[0]);
  return {
    detail: DETAIL,
    start: [left, up, ahead - axialRadius],
    end: [left, up, ahead + Math.max(axialRadius, cornea(radius, 0, 0))],
    rows: LEVELS.map((level) => Array.from({ length: POINTS }, (_, i): AutoMovieVector3Tuple => {
      const turn: number = 2 * Math.PI * i / POINTS;
      const rise: number = level * Math.PI / 180;
      const cosRise: number = AutoMovieGeometryMath.cos(rise);
      const x: number = (turn < Math.PI ? outside : radius) * cosRise * AutoMovieGeometryMath.sin(turn);
      const y: number = radius * cosRise * AutoMovieGeometryMath.cos(turn);
      const deep: number = axialRadius * AutoMovieGeometryMath.sin(rise);
      const front: number = shell(radius, x, y);
      // Ahead of the equator, clear the axial sclera ellipsoid and corneal dome
      // derived from the admitted eye globe without adding the medial caruncle
      // offset; everywhere stay behind the lids' shell.
      const cap: number = rise > 0 ? cornea(radius, x, y) : deep;
      const z: number = Math.min(Math.max(deep, cap), front);
      return [left + x, up + y, ahead + z];
    })),
  };
}
