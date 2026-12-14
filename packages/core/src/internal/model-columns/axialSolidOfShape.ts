import type {
  IAutoMovieGeometry,
  IAutoMoviePrimitiveShape,
} from "@automovie/interface";

import type { IAxialSolid } from "./IAxialSolid";
import { RADIAL_APOTHEM } from "./RADIAL_APOTHEM";
import { SPHERE_RING_COSINE } from "./SPHERE_RING_COSINE";

/**
 * The solid one primitive shape certainly holds, as half-extents about its own
 * centre.
 *
 * Radial polygons use their apothem, not their vertex radius. The sphere core
 * uses the centered ball bounded by every latitude-cell face plane. These are
 * the CPU tessellator's solids; Float32 rendering is a separate narrowing step.
 * Read as two horizontal reaches and a height rather than as a finished disc,
 * because the part's scale stretches the two reaches by different factors and
 * the disc inside the result is the narrower of them. A cone tapers, so what it
 * certainly holds is half its base apothem over its wider half; a plane has no
 * thickness, so nothing is ever inside one; a mesh states no dimensions here
 * and is left to the parts that do.
 */
export function axialSolidOfShape(
  geometry: IAutoMovieGeometry,
): IAxialSolid | null {
  if (geometry.type !== "primitive") return null;
  const shape: IAutoMoviePrimitiveShape = geometry.shape;
  if (shape.type === "sphere") {
    // Each latitude-cell plane is sin(mu)*u/cos(delta) + cos(mu)*y =
    // R*cos(epsilon), and its normal length is at most 1/cos(delta).
    // Thus the mesh contains a centered ball of radius rho below; an equal
    // radius/half-height cylinder lies in that ball because r*r + h*h = rho*rho.
    const core: number =
      (shape.radius * RADIAL_APOTHEM * SPHERE_RING_COSINE) / Math.SQRT2;
    return { across: core, deep: core, centre: 0, half: core };
  }
  if (shape.type === "capsule" || shape.type === "cylinder")
    return {
      across: shape.radius * RADIAL_APOTHEM,
      deep: shape.radius * RADIAL_APOTHEM,
      centre: 0,
      half: shape.height / 2,
    };
  if (shape.type === "cone")
    return {
      across: (shape.radius / 2) * RADIAL_APOTHEM,
      deep: (shape.radius / 2) * RADIAL_APOTHEM,
      centre: shape.height / 4,
      half: shape.height / 4,
    };
  if (shape.type === "box")
    return {
      across: shape.width / 2,
      deep: shape.depth / 2,
      centre: 0,
      half: shape.height / 2,
    };
  return null;
}
