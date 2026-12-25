import type { IPlainBufferKind } from "./IPlainBufferKind";

/** The number arrays that plain content may hold, by the name under which they are written. */
export const PLAIN_BUFFERS: ReadonlyMap<string, IPlainBufferKind> = new Map<string, IPlainBufferKind>([
  ["ArrayBuffer", { width: 1, create: (buffer) => buffer }],
  ["DataView", { width: 1, create: (buffer) => new DataView(buffer) }],
  ["Uint8Array", { width: 1, create: (buffer) => new Uint8Array(buffer) }],
  ["Uint8ClampedArray", { width: 1, create: (buffer) => new Uint8ClampedArray(buffer) }],
  ["Int8Array", { width: 1, create: (buffer) => new Int8Array(buffer) }],
  ["Uint16Array", { width: 2, create: (buffer) => new Uint16Array(buffer) }],
  ["Int16Array", { width: 2, create: (buffer) => new Int16Array(buffer) }],
  ["Uint32Array", { width: 4, create: (buffer) => new Uint32Array(buffer) }],
  ["Int32Array", { width: 4, create: (buffer) => new Int32Array(buffer) }],
  ["BigUint64Array", { width: 8, create: (buffer) => new BigUint64Array(buffer) }],
  ["BigInt64Array", { width: 8, create: (buffer) => new BigInt64Array(buffer) }],
  ["Float16Array", {
    width: 2,
    create(buffer): ArrayBufferView {
      const half: unknown = Reflect.get(globalThis, "Float16Array");
      if (typeof half !== "function")
        throw new TypeError("Half precision arrays are unavailable in this runtime");
      return Reflect.construct(half, [buffer]) as ArrayBufferView;
    },
    settle(view, begin, end): void {
      for (let at: number = begin; at < end; at += 2)
        if ((view.getUint16(at, true) & 0x7fff) > 0x7c00)
          view.setUint16(at, 0x7e00, true);
    },
  }],
  ["Float32Array", {
    width: 4,
    create: (buffer) => new Float32Array(buffer),
    settle(view, begin, end): void {
      for (let at: number = begin; at < end; at += 4)
        if ((view.getUint32(at, true) & 0x7fffffff) > 0x7f800000)
          view.setUint32(at, 0x7fc00000, true);
    },
  }],
  ["Float64Array", {
    width: 8,
    create: (buffer) => new Float64Array(buffer),
    settle(view, begin, end): void {
      for (let at: number = begin; at < end; at += 8)
        if (Number.isNaN(view.getFloat64(at, true)))
          view.setBigUint64(at, 0x7ff8000000000000n, true);
    },
  }],
]);
