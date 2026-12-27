import { ImportFault } from "../../fault/ImportFault";
import type { IGltfStructure } from "../IGltfStructure";
import { ACCESSOR_COMPONENTS } from "../accessor/ACCESSOR_COMPONENTS";
import type { IAccessorComponent } from "../accessor/IAccessorComponent";
import { object } from "../properties/object";

/**
 * Read a pure sparse `VEC3` accessor directly into compact `(indices, values)`
 * arrays without allocating a zero-filled dense vertex-count array. Returns
 * `null` when the accessor has a `bufferView` or is not a sparse `VEC3`.
 */
export function readGltfSparseVec3(
  structure: IGltfStructure,
  accessorIndex: number,
): { readonly indices: Uint32Array; readonly values: Float32Array } | null {
  const accessor: Record<string, unknown> = object(
    structure.source.accessors[accessorIndex],
    `accessors[${accessorIndex}]`,
  );
  if (
    accessor.bufferView !== undefined ||
    accessor.sparse === undefined ||
    accessor.type !== "VEC3"
  )
    return null;
  const type: number = accessor.componentType as number;
  const component: IAccessorComponent | undefined =
    ACCESSOR_COMPONENTS.get(type);
  if (component === undefined) return null;
  const count: number = accessor.count as number;
  const maximum: number | null =
    accessor.normalized === true ? component.maximum : null;
  const sparse: Record<string, unknown> = object(
    accessor.sparse,
    `accessors[${accessorIndex}].sparse`,
  );
  const sparseCount: number = sparse.count as number;
  const indicesMeta: Record<string, unknown> = object(
    sparse.indices,
    `accessors[${accessorIndex}].sparse.indices`,
  );
  const valuesMeta: Record<string, unknown> = object(
    sparse.values,
    `accessors[${accessorIndex}].sparse.values`,
  );
  const indexComp: IAccessorComponent | undefined = ACCESSOR_COMPONENTS.get(
    indicesMeta.componentType as number,
  );
  if (indexComp === undefined) return null;
  const indexView: Record<string, unknown> = object(
    structure.source.bufferViews[indicesMeta.bufferView as number],
    `bufferViews[${indicesMeta.bufferView as number}]`,
  );
  const valueView: Record<string, unknown> = object(
    structure.source.bufferViews[valuesMeta.bufferView as number],
    `bufferViews[${valuesMeta.bufferView as number}]`,
  );
  const indexPayload: Uint8Array =
    structure.source.payloads[indexView.buffer as number]!;
  const valuePayload: Uint8Array =
    structure.source.payloads[valueView.buffer as number]!;
  const indexStart: number =
    ((indexView.byteOffset as number | undefined) ?? 0) +
    ((indicesMeta.byteOffset as number | undefined) ?? 0);
  const valueStart: number =
    ((valueView.byteOffset as number | undefined) ?? 0) +
    ((valuesMeta.byteOffset as number | undefined) ?? 0);
  const places: DataView = new DataView(
    indexPayload.buffer,
    indexPayload.byteOffset + indexStart,
    indexPayload.byteLength - indexStart,
  );
  const stored: DataView = new DataView(
    valuePayload.buffer,
    valuePayload.byteOffset + valueStart,
    valuePayload.byteLength - valueStart,
  );
  const indices: Uint32Array = new Uint32Array(sparseCount);
  const values: Float32Array = new Float32Array(sparseCount * 3);
  const elemBytes: number = component.bytes * 3;
  let previous: number = -1;
  for (let entry: number = 0; entry < sparseCount; ++entry) {
    const element: number = indexComp.read(places, entry * indexComp.bytes);
    if (element <= previous || element >= count)
      throw new ImportFault(
        `accessors[${accessorIndex}].sparse.indices`,
        `They must rise below ${count}, but entry ${entry} is ${element}.`,
      );
    previous = element;
    indices[entry] = element;
    const srcOffset: number = entry * elemBytes;
    const dstOffset: number = entry * 3;
    for (let c: number = 0; c < 3; ++c) {
      const raw: number = component.read(
        stored,
        srcOffset + c * component.bytes,
      );
      values[dstOffset + c] =
        maximum === null ? raw : Math.max(raw / maximum, -1);
    }
  }
  return { indices, values };
}
