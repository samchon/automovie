import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanEyeGlobeDimensions } from "../../head/eye-globe/humanEyeGlobeDimensions";
import type { IHumanLidOpening } from "./IHumanLidOpening";

/** Tear film between the eyeball and its hollow, in millimetres. */
const FILM: number = 0.2;
const DETAIL: number = 5.6;
/** Sketches from the back to the front, in degrees over the middle, and the points of each. */
const LEVELS: readonly number[] = [-60, -30, 0, 25, 45, 65];
const POINTS: number = 16;

/**
 * Draw the hollow of the left eyeball. The eyeball is a ball, but the sac under
 * the lids reaches past its sides to both corners of the opening. There the
 * hollow follows the shell on which the back edges of the lids lie.
 */
export function drawHumanEyePocket({ eye: [left, up, ahead], middle, half, shell }: IHumanLidOpening): AutoMovieGeometryLoftAssembly.ISketch {
  const radius: number = humanEyeGlobeDimensions.radial + FILM;
  const across: number = Math.max(radius, half[0]);
  return {
    detail: DETAIL, start: [left, up, ahead - radius], end: [left, up, ahead + radius],
    rows: LEVELS.map((level) => Array.from({ length: POINTS }, (_, i): AutoMovieVector3Tuple => {
      const turn: number = 2 * Math.PI * i / POINTS;
      const rise: number = level * Math.PI / 180;
      const x: number = middle[0] + across * Math.cos(rise) * Math.sin(turn);
      const y: number = radius * Math.cos(rise) * Math.cos(turn);
      const deep: number = radius * Math.sin(rise);
      return [left + x, up + y, ahead + (rise > 0 ? Math.min(deep, shell(radius, x, y)) : deep)];
    })),
  };
}
