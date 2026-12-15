/**
 * Copy a numeric buffer into a `SharedArrayBuffer`-backed typed view while
 * preserving its exact bit representation (`Float64Array`, `Float32Array`,
 * `Int32Array`, `Uint16Array` or `Int8Array`).
 *
 * Returns the input directly when it is already backed by a `SharedArrayBuffer`
 * of the requested kind, so repeated waves share the same read-only physical
 * memory across every `worker_threads` worker without per-worker duplication.
 */
export function packSharedBufferView<K extends ISharedArrayKind>(
  values: ArrayLike<number>,
  kind: K,
): ISharedArrayByKind[K] {
  const length: number = values.length;
  switch (kind) {
    case "f64": {
      if (
        values instanceof Float64Array &&
        values.buffer instanceof SharedArrayBuffer
      )
        return values as ISharedArrayByKind[K];
      const out: Float64Array<SharedArrayBuffer> = new Float64Array(
        new SharedArrayBuffer(length * 8),
      );
      out.set(values);
      return out as ISharedArrayByKind[K];
    }
    case "f32": {
      if (
        values instanceof Float32Array &&
        values.buffer instanceof SharedArrayBuffer
      )
        return values as ISharedArrayByKind[K];
      const out: Float32Array<SharedArrayBuffer> = new Float32Array(
        new SharedArrayBuffer(length * 4),
      );
      out.set(values);
      return out as ISharedArrayByKind[K];
    }
    case "i32": {
      if (
        values instanceof Int32Array &&
        values.buffer instanceof SharedArrayBuffer
      )
        return values as ISharedArrayByKind[K];
      const out: Int32Array<SharedArrayBuffer> = new Int32Array(
        new SharedArrayBuffer(length * 4),
      );
      out.set(values);
      return out as ISharedArrayByKind[K];
    }
    case "u16": {
      if (
        values instanceof Uint16Array &&
        values.buffer instanceof SharedArrayBuffer
      )
        return values as ISharedArrayByKind[K];
      const out: Uint16Array<SharedArrayBuffer> = new Uint16Array(
        new SharedArrayBuffer(length * 2),
      );
      out.set(values);
      return out as ISharedArrayByKind[K];
    }
    case "i8": {
      if (
        values instanceof Int8Array &&
        values.buffer instanceof SharedArrayBuffer
      )
        return values as ISharedArrayByKind[K];
      const out: Int8Array<SharedArrayBuffer> = new Int8Array(
        new SharedArrayBuffer(length),
      );
      out.set(values);
      return out as ISharedArrayByKind[K];
    }
  }
}

type ISharedArrayKind = "f64" | "f32" | "i32" | "u16" | "i8";

interface ISharedArrayByKind {
  readonly f64: Float64Array<SharedArrayBuffer>;
  readonly f32: Float32Array<SharedArrayBuffer>;
  readonly i32: Int32Array<SharedArrayBuffer>;
  readonly u16: Uint16Array<SharedArrayBuffer>;
  readonly i8: Int8Array<SharedArrayBuffer>;
}
