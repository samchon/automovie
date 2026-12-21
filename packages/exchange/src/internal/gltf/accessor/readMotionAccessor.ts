import { GLTF_LITTLE_ENDIAN } from "../../delivery/gltf/GLTF_LITTLE_ENDIAN";
import { object } from "../properties/object";
import type { IAccessorSource } from "./IAccessorSource";
import { SHAPE_COMPONENTS } from "./SHAPE_COMPONENTS";

/**
 * Copies admitted non-sparse FLOAT values in element order.
 *
 * The accessor must have a buffer view and match the requested motion shape.
 */
export function readMotionAccessor(
  source: IAccessorSource,
  accessorIndex: number,
  expectedType: "SCALAR" | "VEC3" | "VEC4",
  path: string,
): number[] {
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
  const stride: number =
    (bufferView.byteStride as number | undefined) ?? width * 4;
  const base: number =
    ((bufferView.byteOffset as number | undefined) ?? 0) +
    ((accessor.byteOffset as number | undefined) ?? 0);
  const bytes: Uint8Array = source.payloads[bufferView.buffer as number]!;
  const values: number[] = new Array<number>(total);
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
    for (let i: number = 0; i < total; ++i) values[i] = floats[i]!;
    return values;
  }
  const data: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  for (let element: number = 0; element < count; ++element) {
    const rowOffset: number = base + element * stride;
    const dst: number = element * width;
    for (let component: number = 0; component < width; ++component)
      values[dst + component] = data.getFloat32(rowOffset + component * 4, true);
  }
  return values;
}
