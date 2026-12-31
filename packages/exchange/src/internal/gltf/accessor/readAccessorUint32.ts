import { object } from "../properties/object";
import { ACCESSOR_SHAPES } from "./ACCESSOR_SHAPES";
import type { IAccessorShape } from "./IAccessorShape";
import type { IAccessorSource } from "./IAccessorSource";
import { readAccessor } from "./readAccessor";

/**
 * Decode an admitted unsigned-integer index accessor directly to `Uint32Array`,
 * taking a typed-array copy for tightly packed little-endian aligned
 * `UINT8`/`UINT16`/`UINT32` accessors and falling back to `readAccessor`
 * otherwise.
 */
export function readAccessorUint32(
  source: IAccessorSource,
  accessorIndex: number,
): Uint32Array {
  if (IS_LITTLE_ENDIAN) {
    const raw: unknown = source.accessors[accessorIndex];
    if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
      const accessor: Record<string, unknown> = raw as Record<string, unknown>;
      const componentType: unknown = accessor.componentType;
      if (
        (componentType === 5121 ||
          componentType === 5123 ||
          componentType === 5125) &&
        accessor.bufferView !== undefined &&
        accessor.sparse === undefined &&
        accessor.normalized !== true &&
        typeof accessor.type === "string" &&
        typeof accessor.count === "number"
      ) {
        const shape: IAccessorShape | undefined = ACCESSOR_SHAPES.get(
          accessor.type,
        );
        if (shape !== undefined && shape.columns === 1) {
          const bytesPerComp: number =
            componentType === 5121 ? 1 : componentType === 5123 ? 2 : 4;
          const elementBytes: number = shape.rows * bytesPerComp;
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
              const totalComponents: number = accessor.count * shape.rows;
              const byteStart: number = payload.byteOffset + start;
              if (
                byteStart % bytesPerComp === 0 &&
                start >= 0 &&
                start + totalComponents * bytesPerComp <= payload.byteLength
              ) {
                const out: Uint32Array = new Uint32Array(totalComponents);
                if (componentType === 5121)
                  out.set(
                    new Uint8Array(payload.buffer, byteStart, totalComponents),
                  );
                else if (componentType === 5123)
                  out.set(
                    new Uint16Array(payload.buffer, byteStart, totalComponents),
                  );
                else
                  out.set(
                    new Uint32Array(payload.buffer, byteStart, totalComponents),
                  );
                return out;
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
    (length: number): Uint32Array => new Uint32Array(length),
  );
}

const IS_LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
