import type { IAutoMoviePhysicalHullFaces } from "@automovie/interface";

import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import type { IKnownPart } from "../plain-content/IKnownPart";
import { PLAIN_LARGE } from "../plain-content/PLAIN_LARGE";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import type { IModelRecord } from "./IModelRecord";
import { resolveModelProperties } from "./resolveModelProperties";

/**
 * Name the content of a compiled model without its look, whatever id and name it goes by.
 *
 * The look is its materials, its images, the material of each part and its drawing groups.
 * The substances and the surfaces of the parts stay, since solids carry them.
 *
 * Every mesh and hull is written, so this costs time in proportion to the drawing. A
 * drawing that several parts show is written once.
 */
export function modelStructureKey(
  record: IModelRecord,
  properties: IModelRecord["model"]["properties"] = resolveModelProperties(record),
): string {
  const { model, scene, deferredProperties: _deferred, ...tables } = record;
  const kept: Map<object, IKnownPart> = new Map();
  const keep = (item: object, content: object = item): void => {
    if (kept.has(item)) return;
    const { bytes } = encodePlainContent(content, undefined, kept);
    // Large columns within it already stand by their digests, so a mesh itself is often small.
    kept.set(
      item,
      bytes.length < PLAIN_LARGE
        ? { digest: null, bytes: bytes.slice() }
        : { digest: digestSha256Bytes(bytes) },
    );
  };
  // The flat form and the edges of a hull follow from its faces and may not be built yet.
  const keepHull = (hull: IAutoMoviePhysicalHullFaces.IHull): void => {
    if (kept.has(hull)) return;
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

  const {
    id: _id, name: _name, materials: _looks, images: _pictures, parts, entity, ...rest
  } = model;
  // The scene shows the parts, looks and places of the model itself.
  const {
    id: _sceneId, name: _sceneName, entity: stated, parts: _parts,
    materials: _materials, images: _images, affordances: _affordances,
    drawingGroups: _groups, ...shown
  } = scene;
  return digestSha256Bytes(encodePlainContent({
    ...tables,
    model: {
      ...rest,
      properties,
      entity: unnamed(entity),
      parts: parts.map(({ material: _material, ...part }) => part),
    },
    scene: { ...shown, entity: unnamed(stated) },
  }, undefined, kept).bytes);
}

/** An entity without the id of its model. */
function unnamed(
  entity: { readonly id: string } | null | undefined,
): object | null {
  if (!entity) return null;
  const { id: _id, ...content } = entity;
  return content;
}
