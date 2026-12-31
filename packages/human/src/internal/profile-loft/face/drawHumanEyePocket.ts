import {
  AutoMovieGeometryMath,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_EYE_POCKET_FILM } from "./HUMAN_EYE_POCKET_FILM";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { prepareHumanEyeSection } from "./prepareHumanEyeSection";
/** Finest cell as a share of globe radius (1.0 mm on a 12 mm globe), bounded so the lid-margin cut follows the globe closely across all eye sizes. */
const DETAIL_SHARE: number = 1 / 12;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.8, 1.2];
/** Sketches from the back to the front, in degrees over the middle, and the points of each. */
const LEVELS: readonly number[] = [-60, -30, 0, 20, 32, 42, 51, 60, 69, 79];
const POINTS: number = 32;
/** The meridians of each ring. Only their lengths depend on the person. */
const MERIDIANS = Array.from({ length: POINTS }, (_, i): AutoMovieVector2Tuple => {
  const turn: number = 2 * Math.PI * i / POINTS;
  return [AutoMovieGeometryMath.sin(turn), AutoMovieGeometryMath.cos(turn)];
});

/**
 * Draw the hollow of the left eyeball. The eyeball has equatorial radius
 * `radius` and axial semi-axis `axial`, and the sac under the lids reaches past
 * its outer side to the corner of the opening. There the hollow follows the
 * shell on which the back edges of the lids lie. Its inner side ends at the
 * globe, for the lids meet over that corner.
 */
export function drawHumanEyePocket(
  { eye: [left, up, ahead], radius: globe, axial, inner, shell, cornea }: IHumanLidOpening,
): AutoMovieGeometryLoftAssembly.ISketch {
  const radius: number = globe + HUMAN_EYE_POCKET_FILM;
  const axialRadius: number = axial + HUMAN_EYE_POCKET_FILM;
  const outside: number = Math.max(radius, inner(1, "upper")[0]);
  const section = prepareHumanEyeSection({ shell, cornea }, radius, axialRadius, outside);
  const equator = MERIDIANS.map(section.outline);
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * globe),
  );
  return {
    detail,
    start: [left, up, ahead - axialRadius],
    end: [left, up, ahead + Math.max(axialRadius, cornea(radius, 0, 0))],
    rows: LEVELS.map((level) => {
      const rise: number = level * Math.PI / 180;
      const cosRise: number = AutoMovieGeometryMath.cos(rise);
      const deep: number = axialRadius * AutoMovieGeometryMath.sin(rise);
      return equator.map(([lateral, vertical]): AutoMovieVector3Tuple => {
        const x: number = lateral * cosRise;
        const y: number = vertical * cosRise;
        return [left + x, up + y, ahead + section.surface(x, y, deep)];
      });
    }),
  };
}
