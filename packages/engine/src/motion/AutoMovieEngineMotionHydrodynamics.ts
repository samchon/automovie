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

  /** Textbook drag coefficient of a sphere at subcritical Reynolds numbers. */
  export const DRAG: number = 0.47;

  /**
   * Prepare the buoyancy, drag and submerged volume of a body segment.
   *
   * The buoyant and drag forces water puts on one body segment (#3432), the
   * per-segment structure of SWUM (Nakashima, Satou and Miura 2007, J Fluid Sci
   * Tech 2(1):56-67): the limbs move by their joints and the water's forces on
   * every segment move the root, as #3432 describes it (the paper itself not
   * yet read).
   *
   * The segment is taken as the sphere of its colliders' volume, centred on its
   * centre of mass, so its submerged volume below the water plane is the
   * spherical cap's, `π d² (3 r - d) / 3` for a depth `d` of the sphere below
   * the plane. The buoyant force is that volume's weight of water, upward
   * (Archimedes). The drag is the quasi-steady drag of a sphere, `½ ρ C_d A |v|
   * v` against the velocity, `C_d` the sphere's textbook 0.47 in the
   * subcritical range of Reynolds numbers a limb in water reaches (provisional:
   * no drag study was read for it), and `A` the sphere's section scaled by the
   * share of its volume under water.
   *
   * First pass: SWUM's own coefficients, its normal and tangential drag of
   * elongated segments and its added mass are not read; the sphere stands in
   * for every segment, so a limb's drag along and across its axis is the same.
   * Unsteady effects and the free surface's waves are outside a quasi-steady
   * model.
   *
   * @param props The segment's volume, the water plane and the water's density
   *   and gravity.
   * @returns The reader of the segment's centre and velocity: the buoyant
   *   force, drag and submerged volume.
   * @throws {Error} When volume or density is not positive.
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
    const r: number = Math.cbrt((3 * volume) / (4 * Math.PI));
    const section: number = Math.PI * r * r;
    const weight: number = density * gravity;
    const resistance: number = -0.5 * density * DRAG;
    return (segment): IAutoMovieResolveHydrodynamicForce.IForce => {
      const depth: number = Math.max(
        0,
        Math.min(2 * r, surface - (segment.centre.y - r)),
      );
      const submerged: number = (Math.PI * depth * depth * (3 * r - depth)) / 3;
      const speed: number = AutoMovieEngineVector3.length(segment.velocity);
      const area: number = section * (submerged / volume);
      return {
        submerged,
        buoyancy: { x: 0, y: weight * submerged, z: 0 },
        drag: AutoMovieEngineVector3.scale(
          segment.velocity,
          resistance * area * speed,
        ),
      };
    };
  }

  /**
   * Sum a segment's collider volumes in closed form.
   *
   * @param segment The profile's segment.
   * @returns Cubic metres.
   */
  export function volume(segment: IAutoMoviePhysicalSegment): number {
    let sum: number = 0;
    for (const shape of segment.shapes) {
      if (shape.kind === "sphere") sum += (4 / 3) * Math.PI * shape.radius ** 3;
      else if (shape.kind === "capsule")
        sum +=
          Math.PI * shape.radius ** 2 * 2 * shape.halfLength +
          (4 / 3) * Math.PI * shape.radius ** 3;
      else if (shape.kind === "box")
        sum +=
          8 * shape.halfExtents.x * shape.halfExtents.y * shape.halfExtents.z;
      else
        sum += AutoMovieEnginePhysics.hullFacesMass(
          AutoMovieEnginePhysics.physicalShapeHull(shape),
        ).volume;
    }
    return sum;
  }
}
