import {
  AutoMovieEnginePlanarHull,
  AutoMovieEngineViewChain,
} from "@automovie/engine";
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
 *
 * @evidence contracts/development/implementation.md#principled-implementation A tape drawn taut round a body lies on the section's convex hull (the published girths are tape lengths); the outline is read through the engine's own chain, so the tape measures the curve the loft draws. Premise: the path point lies inside the section, which the chain's radius needs.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One chain, one sampling, one monotone-chain hull.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A section the chain refuses is refused with the chain's fault; nothing is patched.
 * @evidence contracts/development/common.md#meaningful-documentation States the unit, the hull and the sampling's error.
 * @evidence contracts/development/implementation.md#efficient-algorithms `PHASES` radius reads and one sort of as many points.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing past the call.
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
      const r: number = AutoMovieEngineViewChain.radius(section, phi);
      return [r * Math.cos(phi), r * Math.sin(phi)];
    },
  );

  return AutoMovieEnginePlanarHull.preparePerimeter(0, 1)(points);
}

/**
 * Phases a section is sampled at for its tape. A chord of an inscribed polygon falls short of its arc by the arc's length times
 * `(length x curvature)^2 / 24`; at 1,440 phases a trunk section of 200 mm reach is sampled every 0.9 mm, under 1e-5 of its girth
 * short wherever its radius of curvature is over 10 mm.
 */
const PHASES: number = 1440;
