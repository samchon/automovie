import {
  AutoMovieEngineGeometry,
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics,
} from "@automovie/engine";

import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";

/** Admit one real convex cell and derive all its consumers' local data once. */
export function ofConvexCellArchetype(input: readonly IAutoMovieVector3[]): AutoMovieArchetypeConvexCell.ICell {
  if (input.length < 4)
    throw new Error("A convex cell needs at least four corners");
  const points: IAutoMovieVector3[] = input.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => {
      return { ...point };
    },
  );
  // Mass properties and visible faces share the same admitted boundary.
  const hull: IAutoMoviePhysicalHullFaces.IHull =
    AutoMovieEnginePhysicalHullFaces.build(points);
  const mass: ReturnType<typeof AutoMovieEnginePhysics.hullFacesMass> =
    AutoMovieEnginePhysics.hullFacesMass(hull);
  if (
    mass.volume <= 0 ||
    ![mass.inertia.x, mass.inertia.y, mass.inertia.z].every(
      (value: number): boolean => value > 0,
    )
  )
    throw new Error(
      "A convex cell needs representable positive local mass data",
    );
  return {
    points,
    geometry: {
      type: "mesh",
      mesh: AutoMovieEngineGeometry.buildPolyhedron(
        hull.faces.map(
          (
            face: IAutoMoviePhysicalHullFaces.IFace,
          ): readonly IAutoMovieVector3[] => face.loop,
        ),
      ),
    },
    volume: mass.volume,
    centroid: mass.centerOfMass,
    unit: mass.inertia,
    inertiaRotation: mass.inertiaRotation,
  };
}
