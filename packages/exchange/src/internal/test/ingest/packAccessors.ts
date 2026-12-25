import { ACCESSOR_SHAPES } from "../../gltf/accessor/ACCESSOR_SHAPES";
import type { IAccessorShape } from "../../gltf/accessor/IAccessorShape";
import type { IAccessorSource } from "../../gltf/accessor/IAccessorSource";

/** Stores each accessor in a buffer view of its own, without a matrix type. */
export function packAccessors(
  fixtures: readonly packAccessors.IAccessorFixture[],
): IAccessorSource {
  const bytes: Uint8Array = new Uint8Array(
    fixtures.reduce((sum: number, { values }): number => sum + values.length * 4, 0),
  );
  const view: DataView = new DataView(bytes.buffer);
  const accessors: object[] = [];
  const bufferViews: object[] = [];
  let byteOffset: number = 0;
  for (const { values, ...accessor } of fixtures) {
    const from: number = byteOffset;
    for (const value of values)
      switch (accessor.componentType) {
        case 5120:
          view.setInt8(byteOffset, value);
          byteOffset += 1;
          break;
        case 5121:
          view.setUint8(byteOffset, value);
          byteOffset += 1;
          break;
        case 5122:
          view.setInt16(byteOffset, value, true);
          byteOffset += 2;
          break;
        case 5123:
          view.setUint16(byteOffset, value, true);
          byteOffset += 2;
          break;
        default:
          view.setFloat32(byteOffset, value, true);
          byteOffset += 4;
      }
    const { rows, columns }: IAccessorShape = ACCESSOR_SHAPES.get(accessor.type)!;
    accessors.push({
      ...accessor,
      bufferView: bufferViews.length,
      count: values.length / (rows * columns),
    });
    bufferViews.push({ buffer: 0, byteOffset: from, byteLength: byteOffset - from });
    byteOffset = Math.ceil(byteOffset / 4) * 4;
  }
  return { accessors, bufferViews, payloads: [bytes] };
}

export namespace packAccessors {
  /** One packed accessor and the raw numbers it stores. */
  export interface IAccessorFixture {
    type: string;
    componentType: number;
    normalized?: boolean;
    values: readonly number[];
  }
}
