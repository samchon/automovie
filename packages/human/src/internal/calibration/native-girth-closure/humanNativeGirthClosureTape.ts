import {
  AutoMovieCorePlanarHull,
  AutoMovieCoreViewChain,
} from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanConicSectionChain } from "../../conic/conic-section/humanConicSectionChain";

/**
 * The taut tape of a section, mm: the perimeter of the convex hull of its outline about its path point.
 *
 * @param values The section's field vector.
 * @param layout Its layout.
 */
export function humanNativeGirthClosureTape(values: readonly number[], layout: IAutoMovieHumanConicSection.ILayout): number {
  const section: IAutoMovieViewChain.ISection = humanConicSectionChain(
    values,
    layout,
  );
  if (section.fault !== null) throw new Error("girth closure: the section is not admitted: " + section.fault);
  const points: AutoMovieVector2Tuple[] = Array.from(
    { length: PHASES },
    (_: unknown, k: number): AutoMovieVector2Tuple => {
      const phi: number = (2 * Math.PI * k) / PHASES;
      const r: number = AutoMovieCoreViewChain.radius(section, phi);
      return [r * Math.cos(phi), r * Math.sin(phi)];
    },
  );

  return AutoMovieCorePlanarHull.preparePerimeter(0, 1)(points);
}

/**
 * Phases a section is sampled at for its tape. A chord of an inscribed polygon falls short of its arc by the arc's length times
 * `(length x curvature)^2 / 24`; at 1,440 phases a trunk section of 200 mm reach is sampled every 0.9 mm, under 1e-5 of its girth
 * short wherever its radius of curvature is over 10 mm.
 */
const PHASES: number = 1440;
