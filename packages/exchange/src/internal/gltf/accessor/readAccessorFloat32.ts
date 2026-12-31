import { object } from "../properties/object";
import { ACCESSOR_COMPONENTS } from "./ACCESSOR_COMPONENTS";
import { ACCESSOR_SHAPES } from "./ACCESSOR_SHAPES";
import type { IAccessorComponent } from "./IAccessorComponent";
import type { IAccessorShape } from "./IAccessorShape";
import type { IAccessorSource } from "./IAccessorSource";
import { accessorColumnByteLength } from "./accessorColumnByteLength";
import { accessorElementByteLength } from "./accessorElementByteLength";
import { readAccessor } from "./readAccessor";

/**
 * Decode an admitted accessor directly to `Float32Array`, taking a zero-overhead
 * typed-array copy for tightly packed little-endian aligned `FLOAT` accessors
 * and falling back to `readAccessor` for strided, normalized, unaligned,
 * integer, or sparse accessors.
 */
export function readAccessorFloat32(
  source: IAccessorSource,
  accessorIndex: number,
): Float32Array {
  if (IS_LITTLE_ENDIAN) {
    const raw: unknown = source.accessors[accessorIndex];
    if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
      const accessor: Record<string, unknown> = raw as Record<string, unknown>;
      if (
        accessor.componentType === 5126 &&
        accessor.bufferView !== undefined &&
        accessor.sparse === undefined &&
        accessor.normalized !== true &&
        typeof accessor.type === "string" &&
        typeof accessor.count === "number"
      ) {
        const shape: IAccessorShape | undefined = ACCESSOR_SHAPES.get(
          accessor.type,
        );
        const component: IAccessorComponent | undefined =
          ACCESSOR_COMPONENTS.get(5126);
        if (shape !== undefined && component !== undefined) {
          const columnBytes: number = accessorColumnByteLength(
            component.bytes,
            shape.rows,
            shape.columns,
          );
          const elementBytes: number = accessorElementByteLength(
            5126,
            accessor.type,
          );
          if (columnBytes === shape.rows * 4) {
            const bufferView: Record<string, unknown> = object(
              source.bufferViews[accessor.bufferView as number],
              `bufferViews[${accessor.bufferView as number}]`,
            );
            const stride: number | undefined = bufferView.byteStride as
              | number
              | undefined;
            if (stride === undefined || stride === elementBytes) {
              const payload: Uint8Array | null | undefined =
                source.payloads[bufferView.buffer as number];
              if (payload !== undefined && payload !== null) {
                const start: number =
                  ((bufferView.byteOffset as number | undefined) ?? 0) +
                  ((accessor.byteOffset as number | undefined) ?? 0);
                const totalComponents: number =
                  accessor.count * shape.rows * shape.columns;
                const byteStart: number = payload.byteOffset + start;
                if (
                  byteStart % 4 === 0 &&
                  start >= 0 &&
                  start + totalComponents * 4 <= payload.byteLength
                ) {
                  const out: Float32Array = new Float32Array(totalComponents);
                  out.set(
                    new Float32Array(payload.buffer, byteStart, totalComponents),
                  );
                  return out;
                }
              }
            }
          }
        }
      }
    }
  }
  return readAccessor(
    source,
    accessorIndex,
    (length: number): Float32Array => new Float32Array(length),
  );
}

const IS_LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
