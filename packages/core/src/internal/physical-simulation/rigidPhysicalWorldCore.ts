import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { physicalHullFacesErode } from "../physical-hull-erosion/physicalHullFacesErode";

/** The solid collider inside a compliant sensor's admitted outer shape. */
export function rigidPhysicalWorldCore(
  solid: IAutoMoviePhysicalShape,
  depth: number,
): IAutoMoviePhysicalShape {
  if (solid.kind === "box")
    return {
      ...solid,
      halfExtents: {
        x: solid.halfExtents.x - depth,
        y: solid.halfExtents.y - depth,
        z: solid.halfExtents.z - depth,
      },
    };
  if (solid.kind === "sphere" || solid.kind === "capsule")
    return { ...solid, radius: solid.radius - depth };
  const points: IAutoMovieVector3[] =
    physicalHullFacesErode(solid.hull!, depth);
  return {
    ...solid,
    points,
    hull: buildPhysicalHullFaces(points),
  };
}
