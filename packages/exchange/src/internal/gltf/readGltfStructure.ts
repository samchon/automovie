import type {
  AutoMovieExternalModelResourceResolver,
  IAutoMovieExternalModelResource,
} from "@automovie/interface";

import type { IGltfStructure } from "./IGltfStructure";
import { ACCESSOR_COMPONENTS } from "./accessor/ACCESSOR_COMPONENTS";
import { ACCESSOR_SHAPES } from "./accessor/ACCESSOR_SHAPES";
import { validateAccessorRange } from "./accessor/validateAccessorRange";
import { validateSparseAccessor } from "./accessor/validateSparseAccessor";
import type { IParsedContainer } from "./container/IParsedContainer";
import { collectExternalResources } from "./container/collectExternalResources";
import { validatePayloadClosure } from "./container/validatePayloadClosure";
import { integerIndex } from "./properties/integerIndex";
import { integerIndices } from "./properties/integerIndices";
import { nonNegativeInteger } from "./properties/nonNegativeInteger";
import { object } from "./properties/object";
import { optionalArray } from "./properties/optionalArray";
import { optionalObject } from "./properties/optionalObject";
import { optionalStringArray } from "./properties/optionalStringArray";
import { positiveInteger } from "./properties/positiveInteger";
import { requiredArray } from "./properties/requiredArray";
import { uniqueStrings } from "./properties/uniqueStrings";
import { inspectExternalModelHierarchy } from "./scene/inspectExternalModelHierarchy";

/**
 * Admits a glTF document whose links, ranges and payloads all resolve.
 *
 * Nodes form a forest and scene roots are its roots. Buffers, views, accessors,
 * sparse ranges and images fit their declared and resident bytes, and every
 * sidecar comes back from the resolver. Material and texture links are left to
 * the program that draws. The first violation throws with its JSON path.
 *
 * @param container The decoded container.
 * @param resolveResource Returns a sidecar's bytes for a URI, or `null`. It is
 *   called once for each external buffer and image entry.
 */
export function readGltfStructure(
  container: IParsedContainer,
  resolveResource?: AutoMovieExternalModelResourceResolver,
): IGltfStructure {
  const document: Record<string, unknown> = object(container.json, "glTF root");
  const asset: Record<string, unknown> = object(document.asset, "glTF asset");
  if (asset.version !== "2.0")
    throw new Error('External models must declare glTF asset.version "2.0".');

  const nodes: unknown[] = optionalArray(document.nodes, "nodes");
  const meshes: unknown[] = optionalArray(document.meshes, "meshes");
  const skins: unknown[] = optionalArray(document.skins, "skins");
  const animations: unknown[] = optionalArray(
    document.animations,
    "animations",
  );
  const scenes: unknown[] = optionalArray(document.scenes, "scenes");
  const buffers: unknown[] = optionalArray(document.buffers, "buffers");
  const bufferViews: unknown[] = optionalArray(
    document.bufferViews,
    "bufferViews",
  );
  const accessors: unknown[] = optionalArray(document.accessors, "accessors");
  const images: unknown[] = optionalArray(document.images, "images");

  nodes.forEach((value: unknown, index: number): void => {
    const node: Record<string, unknown> = object(value, `nodes[${index}]`);
    integerIndex(node.mesh, meshes.length, `nodes[${index}].mesh`);
    integerIndex(node.skin, skins.length, `nodes[${index}].skin`);
    integerIndices(node.children, nodes.length, `nodes[${index}].children`);
  });
  const parentByIndex: Array<number | undefined> =
    inspectExternalModelHierarchy(nodes);
  scenes.forEach((value: unknown, index: number): void => {
    const path: string = `scenes[${index}].nodes`;
    const roots: unknown = object(value, `scenes[${index}]`).nodes;
    integerIndices(roots, nodes.length, path);
    const seen: Set<number> = new Set<number>();
    optionalArray(roots, path).forEach(
      (entry: unknown, rootIndex: number): void => {
        const nodeIndex: number = entry as number;
        if (seen.has(nodeIndex))
          throw new Error(
            `${path}[${rootIndex}] repeats root node ${nodeIndex}.`,
          );
        if (parentByIndex[nodeIndex] !== undefined)
          throw new Error(
            `${path}[${rootIndex}] references non-root node ${nodeIndex}.`,
          );
        seen.add(nodeIndex);
      },
    );
  });
  integerIndex(document.scene, scenes.length, "scene");
  buffers.forEach((value: unknown, index: number): void => {
    const buffer: Record<string, unknown> = object(value, `buffers[${index}]`);
    positiveInteger(buffer.byteLength, `buffers[${index}].byteLength`);
    if (container.format === "gltf" && buffer.uri === undefined)
      throw new Error(
        `buffers[${index}].uri is required by a JSON glTF container.`,
      );
  });
  meshes.forEach((value: unknown, meshIndex: number): void => {
    const mesh: Record<string, unknown> = object(value, `meshes[${meshIndex}]`);
    const primitives: unknown[] = requiredArray(
      mesh.primitives,
      `meshes[${meshIndex}].primitives`,
    );
    if (primitives.length === 0)
      throw new Error(`meshes[${meshIndex}] has no render primitive.`);
    primitives.forEach(
      (primitiveValue: unknown, primitiveIndex: number): void => {
        const path: string = `meshes[${meshIndex}].primitives[${primitiveIndex}]`;
        const primitive: Record<string, unknown> = object(primitiveValue, path);
        const attributes: Record<string, unknown> = object(
          primitive.attributes,
          `${path}.attributes`,
        );
        integerIndex(
          attributes.POSITION,
          accessors.length,
          `${path}.attributes.POSITION`,
          true,
        );
        integerIndex(primitive.indices, accessors.length, `${path}.indices`);
      },
    );
  });
  skins.forEach((value: unknown, index: number): void => {
    const skin: Record<string, unknown> = object(value, `skins[${index}]`);
    const joints: unknown[] = requiredArray(
      skin.joints,
      `skins[${index}].joints`,
    );
    if (joints.length === 0) throw new Error(`skins[${index}] has no joints.`);
    integerIndices(joints, nodes.length, `skins[${index}].joints`);
  });
  bufferViews.forEach((value: unknown, index: number): void => {
    const view: Record<string, unknown> = object(
      value,
      `bufferViews[${index}]`,
    );
    integerIndex(
      view.buffer,
      buffers.length,
      `bufferViews[${index}].buffer`,
      true,
    );
    positiveInteger(view.byteLength, `bufferViews[${index}].byteLength`);
    nonNegativeInteger(
      view.byteOffset ?? 0,
      `bufferViews[${index}].byteOffset`,
    );
    if (
      view.byteStride !== undefined &&
      (typeof view.byteStride !== "number" ||
        Number.isSafeInteger(view.byteStride) === false ||
        view.byteStride < 4 ||
        view.byteStride > 252 ||
        view.byteStride % 4 !== 0)
    )
      throw new Error(
        `bufferViews[${index}].byteStride must be a 4-byte-aligned integer from 4 through 252.`,
      );
  });
  accessors.forEach((value: unknown, index: number): void => {
    const accessor: Record<string, unknown> = object(
      value,
      `accessors[${index}]`,
    );
    integerIndex(
      accessor.bufferView,
      bufferViews.length,
      `accessors[${index}].bufferView`,
    );
    positiveInteger(accessor.count, `accessors[${index}].count`);
    nonNegativeInteger(
      accessor.byteOffset ?? 0,
      `accessors[${index}].byteOffset`,
    );
    if (
      typeof accessor.componentType !== "number" ||
      ACCESSOR_COMPONENTS.has(accessor.componentType) === false ||
      typeof accessor.type !== "string" ||
      ACCESSOR_SHAPES.has(accessor.type) === false
    )
      throw new Error(
        `accessors[${index}] has an unsupported componentType or shape.`,
      );
    validateAccessorRange(accessor, index, bufferViews);
    validateSparseAccessor(accessor, index, bufferViews);
  });
  images.forEach((value: unknown, index: number): void => {
    const image: Record<string, unknown> = object(value, `images[${index}]`);
    if (image.uri === undefined)
      integerIndex(
        image.bufferView,
        bufferViews.length,
        `images[${index}].bufferView`,
        true,
      );
  });

  const extensions: string[] = uniqueStrings([
    ...optionalStringArray(document.extensionsUsed, "extensionsUsed"),
    ...Object.keys(optionalObject(document.extensions, "extensions")),
  ]);
  const resources: IAutoMovieExternalModelResource[] = collectExternalResources(
    buffers,
    images,
  );
  const payloads: Uint8Array[] = validatePayloadClosure({
    format: container.format,
    bin: container.bin,
    buffers,
    bufferViews,
    images,
    resolveResource,
  });
  return {
    format: container.format,
    document,
    nodes,
    meshes,
    skins,
    animations,
    parentByIndex,
    extensions,
    resources,
    source: { accessors, bufferViews, payloads },
  };
}
