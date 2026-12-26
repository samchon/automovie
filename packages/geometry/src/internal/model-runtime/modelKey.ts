import type { IAutoMoviePhysicalHullFaces } from "@automovie/interface";

import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { digestPlainPart } from "../plain-content/digestPlainPart";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import type { IModelRecord } from "./IModelRecord";

/**
 * Name the content of a compiled model, whatever id and name it goes by.
 *
 * Every mesh and hull is written, so this costs time in proportion to the drawing and
 * is asked only by who compares models. A drawing that several parts show is written once.
 */
export function modelKey(record: IModelRecord): string {
  const { model, scene, ...tables } = record;
  const kept: Map<object, { readonly digest: string | null }> = new Map();
  const keep = (item: object, content: object = item): void => {
    if (!kept.has(item)) kept.set(item, { digest: digestPlainPart(content, kept) });
  };
  // The flat form and the edges of a hull follow from its faces and may not be built yet.
  const keepHull = (hull: IAutoMoviePhysicalHullFaces.IHull): void => {
    const { faces, vertices, centre, radius, depth, buried, tolerance } = hull;
    keep(hull, { faces, vertices, centre, radius, depth, buried, tolerance });
  };
  for (const { geometry } of model.parts)
    keep(geometry.type === "mesh" ? geometry.mesh : geometry);
  for (const { geometry, hull } of model.cells.values()) {
    keep(geometry.mesh);
    keepHull(hull);
  }
  for (const shapes of Object.values(tables.solids))
    for (const shape of shapes)
      if (shape.kind === "hull" && shape.hull) keepHull(shape.hull);

  const { id: _id, name: _name, entity, ...rest } = model;
  // The scene shows the parts, looks and places of the model itself.
  const {
    id: _sceneId, name: _sceneName, entity: stated, parts: _parts,
    materials: _materials, images: _images, affordances: _affordances, ...shown
  } = scene;
  return digestSha256Bytes(encodePlainContent({
    ...tables,
    model: { ...rest, entity: unnamed(entity) },
    scene: { ...shown, entity: unnamed(stated) },
  }, undefined, kept).bytes);
}

/** An entity without the id of its model. */
function unnamed(entity: { readonly id: string } | null | undefined): object | null {
  if (!entity) return null;
  const { id: _id, ...content } = entity;
  return content;
}
