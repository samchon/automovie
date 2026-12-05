import type { IAutoMovieResolveHydrodynamicForce } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";

import { AutoMovieEngineMotionHydrodynamics } from "../../motion/AutoMovieEngineMotionHydrodynamics";
import { EQUIVALENT_SPHERE_RADIUS } from "./EQUIVALENT_SPHERE_RADIUS";
import { prepareBuoyantWeight } from "./prepareBuoyantWeight";

/**
 * Prepare the buoyancy, drag and submerged volume of a body segment.
 */
export function hydrodynamicsPrepareResolve(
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
  const density: number = props.density ?? AutoMovieEngineMotionHydrodynamics.WATER;
  const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
  if (volume <= 0 || density <= 0)
    throw new Error("The water's force needs a positive volume and density");
  const r: number = Math.cbrt(volume) * EQUIVALENT_SPHERE_RADIUS;
  const inverseDiameter: number = 1 / (2 * r);
  const section: number = Math.PI * r * r;
  const weight = prepareBuoyantWeight(density, volume, gravity);
  const resistance: number = -0.5 * density * AutoMovieEngineMotionHydrodynamics.DRAG * section;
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
