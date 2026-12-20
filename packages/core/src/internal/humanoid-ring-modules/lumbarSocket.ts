import {
  AutoMovieGeometryVector3,
  AutoMovieGeometryVectorsOperations,
} from "@automovie/geometry";
import type { ISection } from "./ISection";
import { SIDES } from "./SIDES";
import { fitLumbarBend } from "./fitLumbarBend";
import { halfFacetSupport } from "./halfFacetSupport";

const addScaled = AutoMovieGeometryVector3.addScaled;
const UP = AutoMovieGeometryVectorsOperations.UP;

/**
 * Fit the lumbar octagon under a twist of half a facet in either direction.
 * This is a geometric clearance for the rigid joint, not a motion limit.
 *
 * As in Jolt 7f019b736a52 ConvexHullShape::GetSupport (MIT), maximize the
 * vertex projection on each edge normal.
 */
export function lumbarSocket(
  waist: ISection,
  ribs: ISection,
  shoulders: ISection,
): ISection {
  const depth: number = Math.min(waist.depth, ribs.depth);
  const breadth: number = Math.min(waist.breadth, ribs.breadth);
  const cos: number = Math.cos(Math.PI / SIDES);
  const sin: number = Math.sin(Math.PI / SIDES);
  const tangent: number = sin / cos;
  // Reflection symmetry leaves two upper-quadrant edges and three
  // vertices. Normalize each outward normal so its edge projects to one.
  function support(u: number, v: number): number {
    return Math.max(
      halfFacetSupport(depth, 0, u, v, cos, sin),
      halfFacetSupport(
        depth * Math.SQRT1_2,
        breadth * Math.SQRT1_2,
        u,
        v,
        cos,
        sin,
      ),
      halfFacetSupport(0, breadth, u, v, cos, sin),
    );
  }
  const factor: number = 1 / Math.max(
    1,
    support(1 / ribs.depth, tangent / ribs.breadth),
    support(tangent / ribs.depth, 1 / ribs.breadth),
  );
  // The sagittal circles share their superior pole when the smaller
  // centre rises by the difference in radii.
  const radius: number = depth * factor;
  const planar: ISection = {
    centre: addScaled(ribs.centre, UP, ribs.depth - radius),
    depth: radius,
    breadth: breadth * factor,
  };
  return fitLumbarBend(planar, ribs, shoulders, cos, sin);
}
