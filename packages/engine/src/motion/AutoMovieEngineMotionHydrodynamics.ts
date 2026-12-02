import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieResolveHydrodynamicForce,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { AutoMovieEnginePhysics } from "../physics/AutoMovieEnginePhysics";

/** Public hydrodynamic operations for Engine Motion. */
export namespace AutoMovieEngineMotionHydrodynamics {
  /** Fresh water density near its maximum at 4 °C, kg/m³. */
  export const WATER: number = 1000;

  /** Fixed dimensionless drag coefficient for the equivalent sphere. */
  export const DRAG: number = 0.47;

  /**
   * Prepare the buoyancy, drag and submerged volume of a body segment.
   *
   * The segment is an equal-volume sphere. Its submerged cap displaces water
   * and scales the frontal area used for quadratic drag. Pass velocity
   * relative to the water. The approximation uses one drag coefficient in
   * every direction and omits added mass and wave loads.
   * Buoyancy retains a power-of-two scale when the full weight is outside
   * the normal numeric range, so immersion is applied before final scaling.
   *
   * @see JoltPhysics 7f019b736a52, `Jolt/Physics/Collision/Shape/SphereShape.cpp`,
   * `SphereShape::GetSubmergedVolume` for the cap and immersion boundaries.
   * @see JoltPhysics 7f019b736a52, `Jolt/Physics/Body/Body.cpp`,
   * `Body::ApplyBuoyancyImpulse` for the buoyant force.
   * @see https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-of-a-sphere/
   * @throws {Error} When volume or density is nonpositive.
   */
  export function prepareResolve(
    props: Pick<
      IAutoMovieResolveHydrodynamicForce.IProps,
      "volume" | "surface" | "density" | "gravity"
    >,
  ): (
    segment: Pick<
      IAutoMovieResolveHydrodynamicForce.IProps,
      "centre" | "velocity"
    >,
  ) => IAutoMovieResolveHydrodynamicForce.IForce {
    const { volume, surface } = props;
    const density: number = props.density ?? WATER;
    const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
    if (volume <= 0 || density <= 0)
      throw new Error("The water's force needs a positive volume and density");
    const r: number = Math.cbrt(volume) * EQUIVALENT_SPHERE_RADIUS;
    const inverseDiameter: number = 1 / (2 * r);
    const section: number = Math.PI * r * r;
    const weight = prepareBuoyantWeight(density, volume, gravity);
    const resistance: number = -0.5 * density * DRAG * section;
    return ({
      centre,
      velocity,
    }): IAutoMovieResolveHydrodynamicForce.IForce => {
      const depth: number = (surface - centre.y + r) * inverseDiameter;
      if (depth <= 0)
        return {
          submerged: 0,
          buoyancy: { x: 0, y: 0, z: 0 },
          drag: { x: 0, y: 0, z: 0 },
        };
      // Spherical-cap volume fraction with depth measured in diameters.
      const immersed: number = depth >= 1 ? 1 : depth * depth * (3 - 2 * depth);
      return {
        submerged: volume * immersed,
        buoyancy: {
          x: 0,
          y:
            typeof weight === "number"
              ? weight * immersed
              : weight[0] * immersed * weight[1],
          z: 0,
        },
        drag: AutoMovieEngineVector3.scale(
          velocity,
          resistance * immersed * AutoMovieEngineVector3.length(velocity),
        ),
      };
    };
  }

  /**
   * Sum solid collider volumes in cubic metres. Overlaps contribute once per
   * collider.
   */
  export function volume(segment: IAutoMoviePhysicalSegment): number {
    let sum: number = 0;
    for (const shape of segment.shapes) {
      if (shape.kind === "sphere")
        sum += AutoMovieEnginePhysics.primitiveVolume({
          type: "sphere",
          radius: shape.radius,
        });
      else if (shape.kind === "capsule")
        sum += AutoMovieEnginePhysics.primitiveVolume({
          type: "capsule",
          radius: shape.radius,
          height: 2 * shape.halfLength,
        });
      else if (shape.kind === "box")
        sum += AutoMovieEnginePhysics.primitiveVolume({
          type: "box",
          width: 2 * shape.halfExtents.x,
          height: 2 * shape.halfExtents.y,
          depth: 2 * shape.halfExtents.z,
        });
      else
        sum += AutoMovieEnginePhysics.hullFacesMass(
          AutoMovieEnginePhysics.physicalShapeHull(shape),
        ).volume;
    }
    return sum;
  }
}

const EQUIVALENT_SPHERE_RADIUS: number = Math.cbrt(3 / (4 * Math.PI));
const MIN_NORMAL: number = 2 ** -1022;

/**
 * Prepare the full buoyant weight and its deferred binary scale.
 *
 * @see https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html
 * Goldberg (1991), over/underflow counting. Carry exponents separately
 * when a partial product leaves the normal range.
 */
function prepareBuoyantWeight(
  density: number,
  volume: number,
  gravity: number,
): number | [coefficient: number, scale: number] {
  const mass: number = density * volume;
  const weight: number = mass * gravity;
  const magnitude: number = Math.abs(weight);
  if (
    mass >= MIN_NORMAL &&
    magnitude >= MIN_NORMAL &&
    magnitude <= Number.MAX_VALUE
  )
    return weight;
  if (!Number.isFinite(Math.max(density, volume, Math.abs(gravity))))
    return weight;
  if (gravity === 0) return gravity;

  const densityExponent: number = binaryExponent(density);
  const volumeExponent: number = binaryExponent(volume);
  const gravityExponent: number = binaryExponent(Math.abs(gravity));
  const exponent: number = densityExponent + volumeExponent + gravityExponent;
  const significand: number =
    (density / 2 ** densityExponent) *
    (volume / 2 ** volumeExponent) *
    (gravity / 2 ** gravityExponent);
  const scaleExponent: number = Math.min(1023, Math.max(-1022, exponent));
  const scale: number = 2 ** scaleExponent;
  const coefficient: number = significand * 2 ** (exponent - scaleExponent);
  const fullWeight: number = coefficient * scale;
  const fullMagnitude: number = Math.abs(fullWeight);
  return fullMagnitude >= MIN_NORMAL && fullMagnitude <= Number.MAX_VALUE
    ? fullWeight
    : [coefficient, scale];
}

/** Choose a binary exponent whose power of two is finite and nonzero. */
function binaryExponent(magnitude: number): number {
  // log2 can round up to 1024 at the largest finite inputs.
  return Math.min(1023, Math.floor(Math.log2(magnitude)));
}
