import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
  IAutoMovieRigidTransform,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { readLinkFrame } from "./readLinkFrame";

/**
 * Sum the moment of inertia of a link and of all that hangs on it about an axis, kg m squared.
 *
 * @param masses Those of all links as full as they are.
 * @param frames Those of all links, seven numbers each.
 * @param axis Unit direction in the axes of `frames`.
 * @param point A point of the axis there, metres.
 */
export function measureSpinInertia(
  rig: IAutoMovieResolvedRig,
  masses: readonly IAutoMovieRigMass[],
  frames: Float64Array,
  link: number,
  axis: Vector,
  point: Vector,
): number {
  let sum: number = 0;
  for (let one: number = link; one <= rig.links[link]!.last; ++one) {
    const { mass, centre, moments, products } = masses[one]!;
    const frame: IAutoMovieRigidTransform = readLinkFrame(frames, one);
    const { x, y, z }: Vector = Rigid.prepareLocalDirection(frame)(axis);
    const aside: number = V.length(
      V.cross(axis, V.subtract(Rigid.preparePoint(frame)(centre), point)),
    );
    sum += mass * aside * aside + moments.x * x * x + moments.y * y * y + moments.z * z * z
      + 2 * (products.z * x * y + products.y * x * z + products.x * y * z);
  }
  return sum;
}
