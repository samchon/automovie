import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieResolveHydrodynamicForce,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/*
 * Private implementation bindings for the hydrodynamics owner.
 */
export namespace ResolveHydrodynamicForceImplementation {
  /*
   * The buoyant and drag forces water puts on one body segment (#3432), the
   * per-segment structure of SWUM (Nakashima, Satou and Miura 2007, J Fluid Sci
   * Tech 2(1):56-67): the limbs move by their joints and the water's forces on
   * every segment move the root, as #3432 describes it (the paper itself not yet
   * read).
   *
   * The segment is taken as the sphere of its colliders' volume, centred on its
   * centre of mass, so its submerged volume below the water plane is the
   * spherical cap's, `π d² (3 r - d) / 3` for a depth `d` of the sphere below the
   * plane. The buoyant force is that volume's weight of water, upward
   * (Archimedes). The drag is the quasi-steady drag of a sphere, `½ ρ C_d A
   *
   * |v| v`against the velocity,`C_d` the sphere's textbook 0.47 in the
   *
   * Subcritical range of Reynolds numbers a limb in water reaches (provisional:
   * no drag study was read for it), and `A` the sphere's section scaled by the
   * share of its volume under water.
   *
   * First pass: SWUM's own coefficients, its normal and tangential drag of
   * elongated segments and its added mass are not read; the sphere stands in for
   * every segment, so a limb's drag along and across its axis is the same.
   * Unsteady effects and the free surface's waves are outside a quasi-steady
   * model.
   * Parameter props: The segment's volume, the water's density and gravity.
   * Returns: A reader of the buoyant force, the drag and the submerged volume by
   * the segment's centre and velocity and the water plane, which refuses a
   * volume or a density that is not positive.
   */
  export function prepareResolveHydrodynamicForce(
    props: Pick<
      IAutoMovieResolveHydrodynamicForce.IProps,
      "volume" | "density" | "gravity"
    >,
  ): (
    state: Omit<
      IAutoMovieResolveHydrodynamicForce.IProps,
      "volume" | "density" | "gravity"
    >,
  ) => IAutoMovieResolveHydrodynamicForce.IForce {
    const { volume } = props;
    const density: number = props.density ?? WATER;
    const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
    if (volume <= 0 || density <= 0)
      return (): never => {
        throw new Error("The water's force needs a positive volume and density");
      };
    const r: number = Math.cbrt((3 * volume) / (4 * Math.PI));
    const diameter: number = 2 * r;
    const thrice: number = 3 * r;
    const section: number = Math.PI * r * r;
    const weight: number = density * gravity;
    const factor: number = -0.5 * density * DRAG;
    return ({
      centre,
      velocity,
      surface,
    }: Omit<
      IAutoMovieResolveHydrodynamicForce.IProps,
      "volume" | "density" | "gravity"
    >): IAutoMovieResolveHydrodynamicForce.IForce => {
      const depth: number = Math.max(
        0,
        Math.min(diameter, surface - (centre.y - r)),
      );
      const submerged: number =
        (Math.PI * depth * depth * (thrice - depth)) / 3;
      const speed: number = AutoMovieEngineVector3.length(velocity);
      const area: number = section * (submerged / volume);
      return {
        submerged,
        buoyancy: { x: 0, y: weight * submerged, z: 0 },
        drag: AutoMovieEngineVector3.scale(velocity, factor * area * speed),
      };
    };
  }

  /*
   * Fresh water density near its maximum at 4 °C, kg/m³.
   */
  export const WATER: number = 1000;

  /*
   * Textbook drag coefficient of a sphere at subcritical Reynolds numbers.
   */
  export const DRAG: number = 0.47;

  /*
   * A segment's volume from its colliders, summed in closed form.
   * Parameter segment: The profile's segment.
   * Returns: Cubic metres.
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
      else sum += AutoMovieEnginePhysics.hullFacesMass(AutoMovieEnginePhysics.physicalShapeHull(shape)).volume;
    }
    return sum;
  }
}
