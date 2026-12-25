import type {
  IAutoMovieCompiledModel,
  IAutoMovieMeshTarget,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalHullMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { emptyMeshTarget } from "../mesh-building/emptyMeshTarget";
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
): IModelForm | null {
  const hull: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(
    points,
  );
  const mass: IAutoMoviePhysicalHullMass.IResult | null = solidHullMass(hull);
  if (mass === null) return null;
  const target: IAutoMovieMeshTarget = emptyMeshTarget();
  for (let f: number = 0; f < hull.faces.length; ++f) {
    const { loop, normal } = hull.faces[f]!;
    const nx: number = normal.x;
    const ny: number = normal.y;
    const nz: number = normal.z;
    const anx: number = Math.abs(nx);
    const any: number = Math.abs(ny);
    const anz: number = Math.abs(nz);
    const major: number = Math.max(anx, any, anz);
    const u: "x" | "z" = major === anx ? "z" : "x";
    const v: "y" | "z" = major === any ? "z" : "y";
    const a: IAutoMovieVector3 = loop[0]!;
    const au: number = a[u];
    const av: number = a[v];
    for (let i: number = 2; i < loop.length; ++i) {
      const b: IAutoMovieVector3 = loop[i - 1]!;
      const c: IAutoMovieVector3 = loop[i]!;
      const base: number = target.positions.length / 3;
      target.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      target.normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      target.uvs.push(au, av, b[u], b[v], c[u], c[v]);
      target.indices.push(base, base + 1, base + 2);
    }
  }
  const cell: IAutoMovieCompiledModel.ICell = {
    points: hull.vertices,
    hull,
    volume: mass.volume,
    centroid: mass.centerOfMass,
    unit: mass.inertia,
    inertiaRotation: mass.inertiaRotation,
    geometry: { type: "mesh", mesh: { ...target, skin: null } },
  };
  const frame = identity();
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
