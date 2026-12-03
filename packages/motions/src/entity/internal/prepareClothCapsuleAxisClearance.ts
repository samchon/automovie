import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClothCapsuleBounds } from "./IClothCapsuleBounds";
import { clothBounds } from "./clothBounds";

/** Bind a center-of-mass sphere that covers the capsule at every turn angle. */
export function prepareClothCapsuleAxisClearance(
  shape: IAutoMoviePhysicalShapeCapsule,
  { pivot, a, b, linkOffset }: IClothCapsuleSweepGeometry,
): (
  origin: IAutoMovieVector3,
  positions: readonly number[],
) => IClothCapsuleBounds | undefined {
  // Each pole keeps its distance to the pivot under rotation. The capsule is
  // the convex hull of the two end spheres, so their greatest distance plus
  // the cap radius encloses every point. See FCL's pivot-to-vertex term in
  // tbv_motion_bound_visitor-inl.h (ae86ecde788086110f8a4cea54ae1949df8a21d3).
  const radius: number =
    Math.max(
      AutoMovieEngineVector3.distance(a, pivot),
      AutoMovieEngineVector3.distance(b, pivot),
    ) + shape.radius;
  const geometryScale: number = Math.max(
    radius,
    AutoMovieEngineVector3.length(pivot),
    AutoMovieEngineVector3.length(linkOffset),
    AutoMovieEngineVector3.length(shape.transform.position),
    shape.halfLength,
  );
  return (origin, positions): IClothCapsuleBounds | undefined => {
    const scale: number = Math.max(
      geometryScale,
      Math.abs(origin.x),
      Math.abs(origin.y),
      Math.abs(origin.z),
    );
    // Leave room for direct quaternion-vector intermediates (at most 13
    // times a rotated input's scale) and the root and mount additions. Widen
    // for rounding in the pivot correction, the composed link/shape/pole
    // positions and the radius, using their operand scale even when offsets
    // cancel. Then the shared test rounds the final extrema outward.
    if (!(scale < Number.MAX_VALUE / 32)) return undefined;
    const pad: number = Math.max(
      256 * Number.EPSILON * scale,
      Number.MIN_VALUE,
    );
    const reach: number = AutoMovieEngineMath.adjacentFloat64(
      radius + pad,
      true,
    );
    const center: IAutoMovieVector3 = AutoMovieEngineVector3.add(origin, pivot);
    const extent: IAutoMovieVector3 = { x: reach, y: reach, z: reach };
    return {
      capsule: {
        min: AutoMovieEngineVector3.subtract(center, extent),
        max: AutoMovieEngineVector3.add(center, extent),
      },
      cloth: clothBounds(positions),
    };
  };
}

/** The initial world-axis offsets from the root origin. */
interface IClothCapsuleSweepGeometry {
  readonly pivot: IAutoMovieVector3;
  readonly a: IAutoMovieVector3;
  readonly b: IAutoMovieVector3;
  readonly linkOffset: IAutoMovieVector3;
}
