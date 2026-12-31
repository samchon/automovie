import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import type { IModelRecord } from "./IModelRecord";
import { modelStructureKey } from "./modelStructureKey";

/**
 * Name the content of a compiled model, whatever id and name it goes by.
 *
 * The structure writes every mesh and hull, so this costs time in proportion to the
 * drawing and is asked only by who compares models.
 *
 * @param structure The key without the look, when it is known already.
 */
export function modelKey(
  record: IModelRecord,
  resolvedProperties?: IModelRecord["model"]["properties"],
  structure: string = modelStructureKey(record, resolvedProperties),
): string {
  const { model: { materials, images, parts }, scene } = record;
  return digestSha256Bytes(encodePlainContent({
    structure,
    materials,
    images,
    parts: parts.map(({ material }) => material),
    groups: scene.drawingGroups ?? null,
  }).bytes);
}
