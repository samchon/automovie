import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";
import type { IQuadrupedBarrelWrap } from "./IQuadrupedBarrelWrap";
import { vertexQuadrupedBarrel } from "./vertexQuadrupedBarrel";

/**
 * One point of a hull ring in the part's frame.
 *
 * @param section The section.
 * @param shrink The ring's share of the full section, 1 on the cylinder.
 * @param j The vertex's index round the ring.
 * @param y The ring's place along the axis, metres.
 * @returns The point on the shrunken oval at that height.
 */
export function ringQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  shrink: number,
  j: number,
  y: number,
): IAutoMovieVector3 {
  const unit: IQuadrupedBarrelWrap = vertexQuadrupedBarrel(j);
  return {
    x: section.halfWidth * shrink * unit.across,
    y,
    z: section.halfDepth * shrink * unit.along,
  };
}
