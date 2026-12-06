import {
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ORIGIN } from "../reference-frames/ORIGIN";
import type { ISockFaceProbe } from "./ISockFaceProbe";
import type { ISockSweptFace } from "./ISockSweptFace";

/** Bind exact contact for an uncertified pair's padded swept face. */
export function prepareSockSweptFace(
  points: readonly IAutoMovieVector3[],
  pose: IAutoMovieRigidTransform,
): ISockSweptFace {
  const hull: IAutoMoviePhysicalHullFaces.IHull =
    AutoMovieEnginePhysicalHullFaces.build(points);
  // Only the surface vertices are part of the admitted collider.
  const geometry: ISockFaceProbe["geometry"] =
    AutoMovieEnginePhysics.prepareShapeContact({
      id: "sock-face",
      material: "cloth",
      kind: "hull",
      transform: ORIGIN,
      points: hull.vertices,
      hull: { ...hull, buried: 0 },
    });
  return { geometry, bounds: geometry.bounds(pose) };
}
