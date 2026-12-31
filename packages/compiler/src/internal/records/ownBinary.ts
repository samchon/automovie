import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IStore } from "./IStore";
import { bufferByteLength } from "./inputs/bufferByteLength";
import { reserveCopy } from "./reserveCopy";

const ARRAY_BUFFER_DETACHED: (() => boolean) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "detached")?.get;
const ARRAY_BUFFER_SLICE: (
  this: ArrayBuffer,
  begin?: number,
  end?: number,
) => ArrayBuffer =
  ArrayBuffer.prototype.slice;
const TYPED_ARRAY_PROTO: object = Object.getPrototypeOf(Uint8Array.prototype);
const TYPED_ARRAY_LENGTH = Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "byteLength")!.get!;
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
export function ownBinary(value: ArrayBuffer | ArrayBufferView, store: IStore): unknown {
  if (!store.activeTrial) return copyBinary(value, store);
  let bytes: number;
  try {
    bytes = !ArrayBuffer.isView(value) ? bufferByteLength(value) ?? 0
      : value instanceof DataView ? DATA_VIEW_BYTE_LENGTH!.call(value) : TYPED_ARRAY_LENGTH.call(value);
  } catch {
    // Let the ordinary decoder diagnose detached views.
    return copyBinary(value, store);
  }
  const adopt = reserveCopy(store, bytes);
  let copy: unknown;
  try {
    copy = copyBinary(value, store);
    return copy;
  } finally {
    adopt(ArrayBuffer.isView(copy) ? copy.buffer : copy instanceof ArrayBuffer ? copy : undefined);
  }
}

function copyBinary(value: ArrayBuffer | ArrayBufferView, store: IStore): unknown {
  // Close the shape only on views allocated here, before any user can
  // attach properties. Their backing buffers still need inspection.
  function owned(view: ArrayBufferView): ArrayBufferView {
    Object.preventExtensions(view);
    (store.ownedViews ??= new WeakSet()).add(view);
    return view;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto === ArrayBuffer.prototype && value instanceof ArrayBuffer) {
    if (isDetached(value))
      return AutoMovieGeometryPlainContentOperations.decodePlainContent(AutoMovieGeometryPlainContentOperations.encodePlainContent(value).bytes);
    return ARRAY_BUFFER_SLICE.call(value, 0);
  }
  if (ArrayBuffer.isView(value)) {
    if (proto === DataView.prototype && value instanceof DataView) {
      const buffer: ArrayBufferLike =
        DATA_VIEW_BUFFER !== undefined
          ? DATA_VIEW_BUFFER.call(value)
          : value.buffer;
      if (isDetached(buffer))
        return AutoMovieGeometryPlainContentOperations.decodePlainContent(AutoMovieGeometryPlainContentOperations.encodePlainContent(value).bytes);
      const byteOffset: number =
        DATA_VIEW_BYTE_OFFSET !== undefined
          ? DATA_VIEW_BYTE_OFFSET.call(value)
          : value.byteOffset;
      const byteLength: number =
        DATA_VIEW_BYTE_LENGTH !== undefined
          ? DATA_VIEW_BYTE_LENGTH.call(value)
          : value.byteLength;
      const copy: ArrayBuffer = new ArrayBuffer(byteLength);
      if (byteLength > 0)
        new Uint8Array(copy).set(new Uint8Array(buffer, byteOffset, byteLength));
      return owned(new DataView(copy));
    }
    const buffer: ArrayBufferLike =
      TYPED_ARRAY_BUFFER !== undefined
        ? TYPED_ARRAY_BUFFER.call(value)
        : value.buffer;
    if (isDetached(buffer))
      return AutoMovieGeometryPlainContentOperations.decodePlainContent(AutoMovieGeometryPlainContentOperations.encodePlainContent(value).bytes);
    if (proto === Float64Array.prototype && value instanceof Float64Array) {
      const copy: Float64Array = new Float64Array(value);
      AutoMovieGeometryPlainContentOperations.PLAIN_BUFFERS.get("Float64Array")!.settle!(
        new DataView(copy.buffer),
        0,
        copy.byteLength,
      );
      return owned(copy);
    }
    if (proto === Float32Array.prototype && value instanceof Float32Array) {
      const copy: Float32Array = new Float32Array(value);
      AutoMovieGeometryPlainContentOperations.PLAIN_BUFFERS.get("Float32Array")!.settle!(
        new DataView(copy.buffer),
        0,
        copy.byteLength,
      );
      return owned(copy);
    }
    if (proto === Int32Array.prototype && value instanceof Int32Array)
      return owned(new Int32Array(value));
    if (proto === Uint32Array.prototype && value instanceof Uint32Array)
      return owned(new Uint32Array(value));
    if (proto === Uint8Array.prototype && value instanceof Uint8Array)
      return owned(new Uint8Array(value));
    if (
      proto === Uint8ClampedArray.prototype &&
      value instanceof Uint8ClampedArray
    )
      return owned(new Uint8ClampedArray(value));
    if (proto === Int8Array.prototype && value instanceof Int8Array)
      return owned(new Int8Array(value));
    if (proto === Uint16Array.prototype && value instanceof Uint16Array)
      return owned(new Uint16Array(value));
    if (proto === Int16Array.prototype && value instanceof Int16Array)
      return owned(new Int16Array(value));
    if (proto === BigUint64Array.prototype && value instanceof BigUint64Array)
      return owned(new BigUint64Array(value));
    if (proto === BigInt64Array.prototype && value instanceof BigInt64Array)
      return owned(new BigInt64Array(value));
  }
  return AutoMovieGeometryPlainContentOperations.decodePlainContent(AutoMovieGeometryPlainContentOperations.encodePlainContent(value).bytes);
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
