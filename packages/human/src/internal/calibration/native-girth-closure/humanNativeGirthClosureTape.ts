import { AutoMovieCoreViewChain } from "@automovie/core";
import { AutoMovieGeometryPlanarHull } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanConicSectionChain } from "../../conic/conic-section/humanConicSectionChain";
import { humanMeasuredSectionTape } from "../../conic/measured-section/humanMeasuredSectionTape";
import { isHumanMeasuredSection } from "../../conic/measured-section/isHumanMeasuredSection";

/**
 * The taut tape of a section, mm: the perimeter of the convex hull of its outline about its path point.
 *
 * @param values The section's field vector.
 * @param layout Its layout.
 */
export function humanNativeGirthClosureTape(
  values: readonly number[],
  layout: IAutoMovieHumanConicSection.ILayout,
): number {
  const section: IAutoMovieViewChain.ISection = humanConicSectionChain(
    values,
    layout,
  );
  if (section.fault !== null)
    throw new Error("girth closure: the section is not admitted: " + section.fault);
  if (isHumanMeasuredSection(layout)) return humanMeasuredSectionTape(section);
  const points: AutoMovieVector2Tuple[] = Array.from(
    { length: PHASES },
    (_: unknown, k: number): AutoMovieVector2Tuple => {
      const phi: number = (2 * Math.PI * k) / PHASES;
      const r: number = AutoMovieCoreViewChain.radius(section, phi);
      return [r * Math.cos(phi), r * Math.sin(phi)];
    },
  );

  return AutoMovieGeometryPlanarHull.preparePerimeter(0, 1)(points);
}

/**
 * Legacy angular resolution for the hull of a potentially nonconvex chain.
 * Uniform angles give neither uniform arc lengths nor a global error bound.
 */
const PHASES: number = 1440;
