import type {
  IAutoMovieMeshGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mirrorPhysicalHullFaces } from "../convex-hull/physical-hull/mirrorPhysicalHullFaces";
import { mirrorPhysicalHullPoints } from "../convex-hull/physical-hull/mirrorPhysicalHullPoints";
import { transformMesh } from "../mesh-building/transformMesh";
import type { IModelForm } from "../model-form/IModelForm";
import { mirrorFrame } from "./mirrorFrame";

/** Reflect both the element frame and the form's local X, keeping each frame right handed. */
export function mirrorForm(form: IModelForm): IModelForm {
  const plane = { point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } };
  const frame = mirrorFrame(form.frame, plane, "x");
  if (form.geometry.type === "primitive") return { ...form, frame };
  if (
    form.geometry.type !== "mesh" ||
    form.twigs ||
    form.geometry.mesh.targets?.length
  )
    throw new RangeError("An image needs a rigid mesh or primitive.");
  const reflected = (value: IAutoMovieMeshGeometry): IAutoMovieMeshGeometry => ({
    type: "mesh",
    mesh: transformMesh(value.mesh, { scale: { x: -1, y: 1, z: 1 } }),
  });
  const geometry = reflected(form.geometry);
  const flip = (point: IAutoMovieVector3): IAutoMovieVector3 => ({
    ...point,
    x: -point.x,
  });
  const centroid = flip(form.centroid);
  const { x, y, z, w } = form.inertiaRotation;
  const inertiaRotation = { x, y: -y, z: -z, w };
  const ends = (pair: IModelForm.Ends): IModelForm.Ends => {
    const end = ({ centre, points }: IModelForm.Ends[number]) => ({
      centre: flip(centre),
      points: points.map(flip).reverse(),
    });
    return [end(pair[0]), end(pair[1])];
  };
  const result: IModelForm = {
    ...form,
    frame,
    geometry,
    centroid,
    inertiaRotation,
    ...(form.ends && { ends: ends(form.ends) }),
    ...(form.sections && { sections: ends(form.sections) }),
  };
  const { solid, cell } = form;
  if (solid?.kind !== "hull") return result;
  const points = mirrorPhysicalHullPoints(solid.points);
  const source = cell?.hull ?? solid.hull;
  if (!source) return { ...result, solid: { ...solid, points } };
  const hull = mirrorPhysicalHullFaces(points, source);
  return {
    ...result, solid: { ...solid, points, hull },
    ...(cell && { cell: {
      ...cell, points, hull, centroid, inertiaRotation,
      geometry: cell.geometry === form.geometry ? geometry : reflected(cell.geometry),
    } }),
  };
}
