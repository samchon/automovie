import { GLTF_LITTLE_ENDIAN } from "../../delivery/gltf/GLTF_LITTLE_ENDIAN";
import { object } from "../properties/object";
import type { IAccessorSource } from "./IAccessorSource";
import { SHAPE_COMPONENTS } from "./SHAPE_COMPONENTS";

/**
 * Copies admitted non-sparse FLOAT values directly into per-keyframe rows.
 *
 * Avoids allocating an intermediate flat array when unpacking animation output
 * accessors for delivery inspection.
 */
export function readMotionAccessorRows(
  source: IAccessorSource,
  accessorIndex: number,
  expectedType: "SCALAR" | "VEC3" | "VEC4",
  path: string,
  rowCount: number,
): number[][] {
  const accessor: Record<string, unknown> = object(
    source.accessors[accessorIndex],
    `accessors[${accessorIndex}]`,
  );
  if (
    accessor.componentType !== 5126 ||
    accessor.type !== expectedType ||
    accessor.bufferView === undefined ||
    accessor.sparse !== undefined
  )
    throw new Error(
      `${path} must resolve to a non-sparse FLOAT ${expectedType} accessor.`,
    );
  const viewIndex: number = accessor.bufferView as number;
  const bufferView: Record<string, unknown> = object(
    source.bufferViews[viewIndex],
    `bufferViews[${viewIndex}]`,
  );
  const width: number = SHAPE_COMPONENTS[expectedType]!;
  const count: number = accessor.count as number;
  const total: number = count * width;
  const rowWidth: number = total / rowCount;
  if (!Number.isSafeInteger(rowWidth) || rowWidth <= 0)
    throw new Error("Invalid output width.");
  const stride: number =
    (bufferView.byteStride as number | undefined) ?? width * 4;
  const base: number =
    ((bufferView.byteOffset as number | undefined) ?? 0) +
    ((accessor.byteOffset as number | undefined) ?? 0);
  const bytes: Uint8Array = source.payloads[bufferView.buffer as number]!;
  const rows: number[][] = new Array<number[]>(rowCount);
  if (
    stride === width * 4 &&
    GLTF_LITTLE_ENDIAN &&
    base >= 0 &&
    (bytes.byteOffset + base) % 4 === 0 &&
    base + total * 4 <= bytes.byteLength
  ) {
    const floats: Float32Array = new Float32Array(
      bytes.buffer,
      bytes.byteOffset + base,
      total,
    );
    let src: number = 0;
    for (let r: number = 0; r < rowCount; ++r) {
      const row: number[] = new Array<number>(rowWidth);
      for (let c: number = 0; c < rowWidth; ++c) row[c] = floats[src++]!;
      rows[r] = row;
    }
    return rows;
  }
  const data: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  let flat: number = 0;
  for (let r: number = 0; r < rowCount; ++r) {
    const row: number[] = new Array<number>(rowWidth);
    for (let c: number = 0; c < rowWidth; ++c) {
      const element: number = Math.floor(flat / width);
      const component: number = flat - element * width;
      row[c] = data.getFloat32(base + element * stride + component * 4, true);
      ++flat;
    }
    rows[r] = row;
  }
  return rows;
}
