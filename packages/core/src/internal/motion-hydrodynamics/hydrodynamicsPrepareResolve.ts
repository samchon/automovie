import type { IAutoMovieResolveHydrodynamicForce } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { smoothstep } from "../keyframes/envelopes/smoothstep";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { EQUIVALENT_SPHERE_RADIUS } from "./EQUIVALENT_SPHERE_RADIUS";
import { SPHERE_DRAG } from "./SPHERE_DRAG";
import { WATER_DENSITY } from "./WATER_DENSITY";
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
  const density: number = props.density ?? WATER_DENSITY;
  const gravity: number = props.gravity ?? STANDARD_GRAVITY;
  if (volume <= 0 || density <= 0)
    throw new Error("The water's force needs a positive volume and density");
  const r: number = Math.cbrt(volume) * EQUIVALENT_SPHERE_RADIUS;
  const inverseDiameter: number = 1 / (2 * r);
  const section: number = Math.PI * r * r;
  const weight: number | [coefficient: number, scale: number] = prepareBuoyantWeight(
    density,
    volume,
    gravity,
  );
  const resistance: number = -0.5 * density * SPHERE_DRAG * section;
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
    const immersed: number = depth >= 1 ? 1 : smoothstep(depth);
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
      drag: AutoMovieCoreVector3.scale(
        velocity,
        resistance * immersed * AutoMovieCoreVector3.length(velocity),
      ),
    };
  };
}
