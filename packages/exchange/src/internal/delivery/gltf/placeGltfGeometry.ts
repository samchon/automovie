import type {
  IAutoMovieExportError,
  IAutoMovieGeometry,
} from "@automovie/interface";

import type { IGltfBuffer } from "./IGltfBuffer";
import type { IGltfGeometry } from "./IGltfGeometry";
import type { IGltfGeometryBlock } from "./IGltfGeometryBlock";
import type { IGltfUvSet } from "./IGltfUvSet";
import { prepareGltfGeometry } from "./prepareGltfGeometry";

/**
 * A batch pins one generation and influence profile. Only the exact same
 * source object can reuse a local attribute block. Rebase all three address
 * spaces independently and leave mesh, material and joint indices local.
 */
export function placeGltfGeometry(
  buffer: IGltfBuffer,
  source: IAutoMovieGeometry,
  slots: number,
  address: string,
  cache: Map<IAutoMovieGeometry, IGltfGeometryBlock> | undefined,
  tell: (error: IAutoMovieExportError) => void,
): IGltfGeometry | IAutoMovieExportError {
  if (!cache) return prepareGltfGeometry(buffer, source, slots, address, tell);
  const offset: number = 4 * Math.ceil(buffer.length / 4);
  const view: number = buffer.views.length;
  const accessor: number = buffer.accessors.length;
  const block: IGltfGeometryBlock | undefined = cache.get(source);
  if (!block) {
    const first: number = buffer.streams.length;
    const geometry: IGltfGeometry | IAutoMovieExportError = prepareGltfGeometry(
      buffer,
      source,
      slots,
      address,
      tell,
    );
    if ("domain" in geometry) return geometry;
    cache.set(source, {
      offset,
      view,
      accessor,
      length: buffer.length - offset,
      streams: buffer.streams.slice(first),
      views: buffer.views.slice(view),
      accessors: buffer.accessors.slice(accessor),
      geometry,
    });
    return geometry;
  }
  // The limit names the stream that passes it.
  if (block.length > buffer.limit - offset)
    return prepareGltfGeometry(buffer, source, slots, address, tell);
  const bytes: number = offset - block.offset;
  const views: number = view - block.view;
  const indices: number = accessor - block.accessor;
  for (const stream of block.streams)
    buffer.streams.push(bytes ? { ...stream, offset: stream.offset + bytes } : stream);
  for (const item of block.views)
    buffer.views.push(bytes ? { ...item, byteOffset: item.byteOffset + bytes } : item);
  for (const item of block.accessors) {
    const { sparse } = item;
    buffer.accessors.push(
      !views
        ? item
        : sparse
          ? {
              ...item,
              sparse: {
                count: sparse.count,
                indices: {
                  ...sparse.indices,
                  bufferView: sparse.indices.bufferView + views,
                },
                values: { bufferView: sparse.values.bufferView + views },
              },
            }
          : { ...item, bufferView: item.bufferView! + views },
    );
  }
  buffer.length = offset + block.length;
  const { geometry } = block;
  return {
    ...geometry,
    meshes: new Map(),
    uvs: indices
      ? new Map(
          [...geometry.uvs].map(([number, set]): [number, IGltfUvSet] => [
            number,
            { ...set, accessor: set.accessor + indices },
          ]),
        )
      : geometry.uvs,
    coordinates: new Map(),
    tangents: new Map(),
    attributes: rebase(geometry.attributes),
    indices: geometry.indices === undefined
      ? undefined
      : geometry.indices + indices,
    morphs: indices && geometry.morphs
      ? {
          ...geometry.morphs,
          attributes: geometry.morphs.attributes.map(rebase),
        }
      : geometry.morphs,
  };

  function rebase(input: Record<string, number>): Record<string, number> {
    if (!indices) return input;
    const result: Record<string, number> = {};
    for (const [key, index] of Object.entries(input))
      result[key] =
      index + indices;
    return result;
  }
}
