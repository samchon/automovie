import type {
  IAutoMovieCompiledModel,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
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
  const hull: string | undefined = form.cell
    ? digestHull(form.cell.hull, digest)
    : form.solid?.kind === "hull" && form.solid.hull !== undefined
      ? digestHull(form.solid.hull, digest)
      : undefined;
  const cell: string | undefined = form.cell
    ? digestCell(form.cell, geometry, hull!, digest)
    : undefined;
  const solid: string | undefined = form.solid
    ? digestSolid(form.solid, form.cell?.hull, hull, digest)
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
    ...(cell.points === cell.hull.vertices ? {} : { points: cell.points }),
  });
}

function digestSolid(
  solid: IAutoMoviePhysicalShape,
  cellHull: IAutoMoviePhysicalHullFaces.IHull | undefined,
  hullDigest: string | undefined,
  digest: (value: unknown) => string,
): string {
  if (solid.kind === "hull") {
    if (solid.hull !== undefined) {
      const ownHull: string =
        solid.hull === cellHull && hullDigest !== undefined
          ? hullDigest
          : digestHull(solid.hull, digest);
      return digest({
        kind: "hull",
        hull: ownHull,
        ...(solid.points === solid.hull.vertices ? {} : { points: solid.points }),
      });
    }
    return digest({ kind: "hull", points: solid.points });
  }
  const { id: _id, material: _material, transform: _transform, ...rest } = solid;
  return digest(rest);
}
