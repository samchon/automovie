import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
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
 * Draw the hollow of the left eyeball. The eyeball is a ball, but the sac under
 * the lids reaches past its outer side to the corner of the opening. There the
 * hollow follows the shell on which the back edges of the lids lie. Its inner
 * side ends at the ball, for the lids meet over that corner.
 */
export function drawHumanEyePocket({ eye: [left, up, ahead], radius: globe, middle, half, shell }: IHumanLidOpening): AutoMovieGeometryLoftAssembly.ISketch {
  const radius: number = globe + FILM;
  const outside: number = Math.max(radius, middle[0] + half[0]);
  return {
    detail: DETAIL, start: [left, up, ahead - radius], end: [left, up, ahead + Math.max(radius, shell(radius, 0, 0))],
    rows: LEVELS.map((level) => Array.from({ length: POINTS }, (_, i): AutoMovieVector3Tuple => {
      const turn: number = 2 * Math.PI * i / POINTS;
      const rise: number = level * Math.PI / 180;
      const x: number = (turn < Math.PI ? outside : radius) * Math.cos(rise) * Math.sin(turn);
      const y: number = radius * Math.cos(rise) * Math.cos(turn);
      const deep: number = radius * Math.sin(rise);
      const front: number = shell(radius, x, y);
      // On the anterior corneal cap (within 0.55 radii of the gaze axis, where
      // the cornea can protrude ahead of the sclera sphere and medial caruncle
      // offset is zero), clear the cornea; elsewhere stay behind the lids' shell.
      const cap: number = rise > 0 && Math.hypot(x, y) <= 0.55 * radius ? front : deep;
      const z: number = Math.min(Math.max(deep, cap), front);
      return [left + x, up + y, ahead + z];
    })),
  };
}
