import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

const ARRAY_BUFFER_DETACHED: (() => boolean) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "detached")?.get;
const ARRAY_BUFFER_SLICE: (this: ArrayBuffer, begin?: number, end?: number) => ArrayBuffer =
  ArrayBuffer.prototype.slice;
const TYPED_ARRAY_PROTO: object = Object.getPrototypeOf(Uint8Array.prototype);
const TYPED_ARRAY_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "buffer")?.get;
const DATA_VIEW_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "buffer")?.get;
const DATA_VIEW_BYTE_OFFSET: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "byteOffset")?.get;
const DATA_VIEW_BYTE_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "byteLength")?.get;

/**
 * Copy the visible bytes of a buffer or view into a buffer of their own,
 * canonicalizing float NaN bit payloads to match `Plain.encodePlainContent`.
 */
export function ownBinary(value: ArrayBuffer | ArrayBufferView): unknown {
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto === ArrayBuffer.prototype && value instanceof ArrayBuffer) {
    if (isDetached(value))
      return Plain.decodePlainContent(Plain.encodePlainContent(value).bytes);
    return ARRAY_BUFFER_SLICE.call(value, 0);
  }
  if (ArrayBuffer.isView(value)) {
    if (proto === DataView.prototype && value instanceof DataView) {
      const buffer: ArrayBufferLike =
        DATA_VIEW_BUFFER !== undefined ? DATA_VIEW_BUFFER.call(value) : value.buffer;
      if (isDetached(buffer))
        return Plain.decodePlainContent(Plain.encodePlainContent(value).bytes);
      const byteOffset: number =
        DATA_VIEW_BYTE_OFFSET !== undefined ? DATA_VIEW_BYTE_OFFSET.call(value) : value.byteOffset;
      const byteLength: number =
        DATA_VIEW_BYTE_LENGTH !== undefined ? DATA_VIEW_BYTE_LENGTH.call(value) : value.byteLength;
      const copy: ArrayBuffer = new ArrayBuffer(byteLength);
      if (byteLength > 0)
        new Uint8Array(copy).set(new Uint8Array(buffer, byteOffset, byteLength));
      return new DataView(copy);
    }
    const buffer: ArrayBufferLike =
      TYPED_ARRAY_BUFFER !== undefined ? TYPED_ARRAY_BUFFER.call(value) : value.buffer;
    if (isDetached(buffer))
      return Plain.decodePlainContent(Plain.encodePlainContent(value).bytes);
    if (proto === Float64Array.prototype && value instanceof Float64Array) {
      const copy: Float64Array = new Float64Array(value);
      let view: DataView | undefined;
      for (let i: number = 0; i < copy.length; ++i) {
        if (Number.isNaN(copy[i]!)) {
          view ??= new DataView(copy.buffer);
          view.setBigUint64(i * 8, 0x7ff8000000000000n, true);
        }
      }
      return copy;
    }
    if (proto === Float32Array.prototype && value instanceof Float32Array) {
      const copy: Float32Array = new Float32Array(value);
      let view: DataView | undefined;
      for (let i: number = 0; i < copy.length; ++i) {
        if (Number.isNaN(copy[i]!)) {
          view ??= new DataView(copy.buffer);
          view.setUint32(i * 4, 0x7fc00000, true);
        }
      }
      return copy;
    }
    if (proto === Int32Array.prototype && value instanceof Int32Array)
      return new Int32Array(value);
    if (proto === Uint32Array.prototype && value instanceof Uint32Array)
      return new Uint32Array(value);
    if (proto === Uint8Array.prototype && value instanceof Uint8Array)
      return new Uint8Array(value);
    if (proto === Uint8ClampedArray.prototype && value instanceof Uint8ClampedArray)
      return new Uint8ClampedArray(value);
    if (proto === Int8Array.prototype && value instanceof Int8Array)
      return new Int8Array(value);
    if (proto === Uint16Array.prototype && value instanceof Uint16Array)
      return new Uint16Array(value);
    if (proto === Int16Array.prototype && value instanceof Int16Array)
      return new Int16Array(value);
    if (proto === BigUint64Array.prototype && value instanceof BigUint64Array)
      return new BigUint64Array(value);
    if (proto === BigInt64Array.prototype && value instanceof BigInt64Array)
      return new BigInt64Array(value);
  }
  return Plain.decodePlainContent(Plain.encodePlainContent(value).bytes);
}

/** Check whether an ArrayBuffer is detached via the intrinsic getter. */
function isDetached(buffer: ArrayBufferLike): boolean {
  if (!(buffer instanceof ArrayBuffer)) return false;
  if (ARRAY_BUFFER_DETACHED !== undefined)
    return Boolean(ARRAY_BUFFER_DETACHED.call(buffer));
  try {
    new Uint8Array(buffer, 0, 0);
    return false;
  } catch {
    return true;
  }
}
