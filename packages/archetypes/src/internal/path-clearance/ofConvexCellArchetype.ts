import {
  AutoMovieCoreGeometry,
  AutoMovieCorePhysicalHullFaces,
  AutoMovieCorePhysics,
} from "@automovie/core";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";

/** Admit one real convex cell and derive all its consumers' local data once. */
export function ofConvexCellArchetype(
  input: readonly IAutoMovieVector3[],
): AutoMovieArchetypeConvexCell.ICell {
  if (input.length < 4)
    throw new Error("A convex cell needs at least four corners");
  const points: IAutoMovieVector3[] = input.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => {
      return { ...point };
    },
  );
  // Mass properties and visible faces share the same admitted boundary.
  const hull: IAutoMoviePhysicalHullFaces.IHull =
    AutoMovieCorePhysicalHullFaces.build(points);
  const mass: ReturnType<typeof AutoMovieCorePhysics.hullFacesMass> =
    AutoMovieCorePhysics.hullFacesMass(hull);
  if (
    mass.volume <= 0 ||
    mass.inertia.x <= 0 ||
    mass.inertia.y <= 0 ||
    mass.inertia.z <= 0
  )
    throw new Error(
      "A convex cell needs representable positive local mass data",
    );
  return {
    points,
    geometry: {
      type: "mesh",
      mesh: AutoMovieCoreGeometry.buildPolyhedron(
        hull.faces.map(
          (
            face: IAutoMoviePhysicalHullFaces.IFace,
          ): readonly IAutoMovieVector3[] => face.loop,
        ),
      ),
    },
    hull,
    volume: mass.volume,
    centroid: mass.centerOfMass,
    unit: mass.inertia,
    inertiaRotation: mass.inertiaRotation,
  };
}
