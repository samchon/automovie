import type {
  IAutoMovieCompiledModel,
  IAutoMovieMeshTarget,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalHullMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { emptyMeshTarget } from "../mesh-building/emptyMeshTarget";
import { pushFlatTriangle } from "../mesh-building/pushFlatTriangle";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { identity } from "../rigid-transforms/transform/identity";
import type { IModelForm } from "./IModelForm";

/**
 * The convex solid around some points, or `null` where they span no volume.
 *
 * The same face loops determine the display, contact planes and mass integral.
 */
export function convexCell(
  points: readonly IAutoMovieVector3[],
  moments: boolean = true,
): IModelForm | null {
  const hull: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(
    points,
  );
  const frame = identity();
  let volume: number = 0;
  let centroid: IAutoMovieVector3 = frame.translation;
  let unit: IAutoMovieVector3 = frame.translation;
  let inertiaRotation = frame.rotation;
  if (moments) {
    const mass: IAutoMoviePhysicalHullMass.IResult | null = solidHullMass(hull);
    if (mass === null) return null;
    volume = mass.volume;
    centroid = mass.centerOfMass;
    unit = mass.inertia;
    inertiaRotation = mass.inertiaRotation;
  } else if (hull.faces.length === 0) {
    return null;
  }
  const target: IAutoMovieMeshTarget = emptyMeshTarget();
  for (const { loop, normal } of hull.faces) {
    const major: number = Math.max(
      Math.abs(normal.x),
      Math.abs(normal.y),
      Math.abs(normal.z),
    );
    const u: "x" | "z" = major === Math.abs(normal.x) ? "z" : "x";
    const v: "y" | "z" = major === Math.abs(normal.y) ? "z" : "y";
    for (let i: number = 2; i < loop.length; ++i) {
      const a: IAutoMovieVector3 = loop[0]!;
      const b: IAutoMovieVector3 = loop[i - 1]!;
      const c: IAutoMovieVector3 = loop[i]!;
      pushFlatTriangle(target, [
        [a, a[u], a[v]],
        [b, b[u], b[v]],
        [c, c[u], c[v]],
      ]);
    }
  }
  const cell: IAutoMovieCompiledModel.ICell = {
    points: hull.vertices,
    hull,
    volume,
    centroid,
    unit,
    inertiaRotation,
    geometry: { type: "mesh", mesh: { ...target, skin: null } },
  };
  return {
    geometry: cell.geometry,
    frame,
    cell,
    volume: cell.volume,
    centroid: cell.centroid,
    unit: cell.unit,
    inertiaRotation: cell.inertiaRotation,
    solid: {
      id: "",
      material: "",
      kind: "hull",
      points: hull.vertices,
      hull,
      transform: { position: frame.translation, rotation: frame.rotation },
    },
  };
}
