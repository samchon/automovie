import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";
import { QUADRUPED_BARREL_SIDES } from "./QUADRUPED_BARREL_SIDES";
import type { IQuadrupedBarrelWrap } from "./IQuadrupedBarrelWrap";
import { vertexQuadrupedBarrel } from "./vertexQuadrupedBarrel";

/**
 * The hull's generating points in the part's frame.
 *
 * @param section The section.
 * @param length The axis's length between the ends' centres, metres.
 * @returns The two cylinder rings, the cap rings and the two poles.
 */
export function pointsQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  length: number,
): IAutoMovieVector3[] {
  const half: number = length / 2;
  const result: IAutoMovieVector3[] = [];
  for (const sign of [-1, 1])
    for (let k: number = 0; k < LATITUDES; k++) {
      const angle: number = (k * Math.PI) / (2 * LATITUDES);
      const shrink: number = Math.cos(angle);
      const y: number = sign * (half + section.halfDepth * Math.sin(angle));
      for (let j: number = 0; j < QUADRUPED_BARREL_SIDES; j++)
        result.push(ring(section, shrink, j, y));
    }
  result.push({ x: 0, y: -(half + section.halfDepth), z: 0 });
  result.push({ x: 0, y: half + section.halfDepth, z: 0 });
  return result;
}

/**
 * One point of a ring.
 */
function ring(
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

/**
 * Rings on each half-ellipsoid end, the cylinder's rim included; the pole
 * closes it.
 */
const LATITUDES: number = 4;
