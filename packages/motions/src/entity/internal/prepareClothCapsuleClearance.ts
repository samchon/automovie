import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Bounds of one prop placement and one completed cloth state. */
export interface IClothCapsuleBounds {
  readonly capsule: IAutoMoviePhysicalShapeBounds.IResult;
  readonly cloth: IAutoMoviePhysicalShapeBounds.IResult;
}

/** Bind the two end spheres whose convex hull is the displayed capsule. */
export function prepareClothCapsuleClearance(
  shape: IAutoMoviePhysicalShapeCapsule,
  linkAt: (root: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
): (
  root: IAutoMovieRigidTransform,
  positions: readonly number[],
) => IClothCapsuleBounds | undefined {
  const sphereBounds: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeBoundsFromFrame
  > = AutoMovieEnginePhysics.preparePhysicalShapeBoundsFromFrame({
    kind: "sphere",
    id: shape.id,
    material: shape.material,
    transform: shape.transform,
    radius: shape.radius,
  });
  const a: IAutoMovieVector3 = { x: 0, y: -shape.halfLength, z: 0 };
  const b: IAutoMovieVector3 = { x: 0, y: shape.halfLength, z: 0 };
  return (root, positions): IClothCapsuleBounds | undefined => {
    let link: IAutoMovieRigidTransform;
    try {
      link = linkAt(root);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return undefined;
    }
    const capsule: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(link)(shape.transform);
    const point: (local: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(capsule);
    const from: IAutoMoviePhysicalShapeBounds.IResult = sphereBounds(
      point(a),
      capsule.rotation,
    );
    const to: IAutoMoviePhysicalShapeBounds.IResult = sphereBounds(
      point(b),
      capsule.rotation,
    );
    return {
      capsule: {
        min: {
          x: Math.min(from.min.x, to.min.x),
          y: Math.min(from.min.y, to.min.y),
          z: Math.min(from.min.z, to.min.z),
        },
        max: {
          x: Math.max(from.max.x, to.max.x),
          y: Math.max(from.max.y, to.max.y),
          z: Math.max(from.max.z, to.max.z),
        },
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
    const pad: number = Math.max(256 * Number.EPSILON * scale, Number.MIN_VALUE);
    const reach: number = AutoMovieEngineMath.adjacentFloat64(radius + pad, true);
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

/** Prove strict separation of the swept props and adjacent cloth states. */
export function hasClothCapsuleClearance(
  from: IClothCapsuleBounds,
  to: IClothCapsuleBounds,
): boolean {
  // The fixed end spheres or the rotation-enclosing sphere translate along a
  // straight line. Their extrema lie in the union bounds of the two keys.
  // Each cloth face lies in the bounds of its particles, including the pins.
  // Widen the single rounded sphere extremum outward before testing the gap.
  let separated: boolean = false;
  for (const axis of ["x", "y", "z"] as const) {
    const low: number = Math.min(from.capsule.min[axis], to.capsule.min[axis]);
    const high: number = Math.max(from.capsule.max[axis], to.capsule.max[axis]);
    const clothLow: number = Math.min(from.cloth.min[axis], to.cloth.min[axis]);
    const clothHigh: number = Math.max(from.cloth.max[axis], to.cloth.max[axis]);
    if (
      !(
        Math.max(Math.abs(low), Math.abs(high), Math.abs(clothLow), Math.abs(clothHigh)) <
        Number.MAX_VALUE
      )
    )
      return false;
    separated ||=
      AutoMovieEngineMath.adjacentFloat64(high, true) < clothLow ||
      clothHigh < AutoMovieEngineMath.adjacentFloat64(low, false);
  }
  return separated;
}

/** Bound every displayed cloth face and pin by the recorded vertex extrema. */
function clothBounds(positions: readonly number[]): IAutoMoviePhysicalShapeBounds.IResult {
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (let i: number = 0; i < positions.length; i += 3) {
    min.x = Math.min(min.x, positions[i]!);
    min.y = Math.min(min.y, positions[i + 1]!);
    min.z = Math.min(min.z, positions[i + 2]!);
    max.x = Math.max(max.x, positions[i]!);
    max.y = Math.max(max.y, positions[i + 1]!);
    max.z = Math.max(max.z, positions[i + 2]!);
  }
  return { min, max };
}
