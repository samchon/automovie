import { addScaled } from "../vectors/vector3";
import { UP } from "../vectors/vector3/UP";
import type { ISection } from "./ISection";
import { SIDES } from "./SIDES";

/**
 * Fit the lumbar octagon under a twist of half a facet in either direction.
 * This is a geometric clearance for the rigid joint, not a motion limit.
 *
 * As in Jolt 7f019b736a52 ConvexHullShape::GetSupport (MIT), maximize the
 * vertex projection on each edge normal. Include interior extrema as in
 * pbrt-v4 20e41fd83789 AnimatedTransform::BoundPointMotion (Apache-2.0).
 * For this planar turn the projection is a cos(t) + b sin(t), so its peak
 * is at atan2(b, a) if reached, otherwise at the endpoint.
 */
export function lumbarSocket(waist: ISection, ribs: ISection): ISection {
  const depth: number = Math.min(waist.depth, ribs.depth);
  const breadth: number = Math.min(waist.breadth, ribs.breadth);
  const angle: number = Math.PI / SIDES;
  const cos: number = Math.cos(angle);
  const sin: number = Math.sin(angle);
  const tangent: number = sin / cos;
  // Reflection symmetry leaves two upper-quadrant edges and three
  // vertices. Normalize each outward normal so its edge projects to one.
  function support(u: number, v: number): number {
    function peak(x: number, z: number): number {
      const a: number = u * x + v * z;
      const b: number = Math.abs(u * z - v * x);
      return b <= a * tangent ? Math.hypot(a, b) : a * cos + b * sin;
    }
    return Math.max(
      peak(depth, 0),
      peak(depth * Math.SQRT1_2, breadth * Math.SQRT1_2),
      peak(0, breadth),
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
  return {
    centre: addScaled(ribs.centre, UP, ribs.depth - radius),
    depth: radius,
    breadth: breadth * factor,
  };
}
