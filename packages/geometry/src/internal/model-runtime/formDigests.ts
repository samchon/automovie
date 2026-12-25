import type {
  IAutoMovieCompiledModel,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";

/**
 * Compute canonical content digests of one form's invariant `geometry`, `cell`,
 * and `solid` once so repeated assemblies reuse them without re-serializing
 * meshes, hulls, or derived flat/edge tables.
 */
export function formDigests(
  form: Pick<IModelForm, "geometry" | "cell" | "solid">,
  digest: (value: unknown) => string,
): IModelForm.IDigests {
  const geometry: string = digest(form.geometry);
  const hullSource: IAutoMoviePhysicalHullFaces.IHull | undefined =
    form.cell?.hull ??
    (form.solid?.kind === "hull" ? form.solid.hull : undefined);
  const hull: string | undefined =
    hullSource !== undefined ? digestHull(hullSource, digest) : undefined;
  const cellGeometry: string | undefined = form.cell
    ? form.cell.geometry === form.geometry
      ? geometry
      : digest(form.cell.geometry)
    : undefined;
  const cell: string | undefined = form.cell
    ? digestCell(form.cell, cellGeometry!, hull!, digest)
    : undefined;
  const solid: string | undefined = form.solid
    ? digestSolid(form.solid, hullSource, hull, digest)
    : undefined;
  return {
    geometry,
    ...(hull !== undefined && { hull }),
    ...(cell !== undefined && { cell }),
    ...(solid !== undefined && { solid }),
  };
}

function digestHull(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  digest: (value: unknown) => string,
): string {
  // Hash primary geometric hull fields without reading or serializing derived
  // `flat` and `edges` caches, which are deterministic functions of `faces`.
  return digest({
    faces: hull.faces,
    vertices: hull.vertices,
    centre: hull.centre,
    radius: hull.radius,
    depth: hull.depth,
    buried: hull.buried,
    tolerance: hull.tolerance,
  });
}

function digestCell(
  cell: IAutoMovieCompiledModel.ICell,
  geometry: string,
  hull: string,
  digest: (value: unknown) => string,
): string {
  return digest({
    volume: cell.volume,
    centroid: cell.centroid,
    unit: cell.unit,
    inertiaRotation: cell.inertiaRotation,
    hull,
    geometry,
    ...(samePointList(cell.points, cell.hull.vertices)
      ? {}
      : { points: cell.points }),
  });
}

function digestSolid(
  solid: IAutoMoviePhysicalShape,
  hullSource: IAutoMoviePhysicalHullFaces.IHull | undefined,
  hullDigest: string | undefined,
  digest: (value: unknown) => string,
): string {
  if (solid.kind === "hull") {
    if (solid.hull !== undefined) {
      const ownHull: string =
        solid.hull === hullSource && hullDigest !== undefined
          ? hullDigest
          : digestHull(solid.hull, digest);
      return digest({
        kind: "hull",
        hull: ownHull,
        ...(samePointList(solid.points, solid.hull.vertices)
          ? {}
          : { points: solid.points }),
      });
    }
    return digest({ kind: "hull", points: solid.points });
  }
  const { id: _id, material: _material, transform: _transform, ...rest } = solid;
  return digest(rest);
}

function samePointList(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    const p: IAutoMovieVector3 = a[i]!;
    const q: IAutoMovieVector3 = b[i]!;
    if (!Object.is(p.x, q.x) || !Object.is(p.y, q.y) || !Object.is(p.z, q.z))
      return false;
  }
  return true;
}
