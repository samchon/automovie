// Decode only private, digest-verified records produced by encode.
export function decode(bytes: Uint8Array): unknown {
  const view: DataView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset: number = 0;
  function take(size: number): number {
    if (!Number.isSafeInteger(size) || size < 0 || size > bytes.length - offset)
      throw new RangeError("Truncated compiler data");
    offset += size;
    return offset - size;
  }
  function count(): number {
    const size: number = view.getFloat64(take(8), true);
    if (!Number.isSafeInteger(size) || size < 0 || size > bytes.length - offset)
      throw new RangeError("Invalid compiler data length");
    return size;
  }
  function text(): string {
    const size: number = count();
    const start: number = take(size * 2);
    let result: string = "";
    for (let i: number = 0; i < size; ++i)
      result += String.fromCharCode(view.getUint16(start + i * 2, true));
    return result;
  }
  function binary(): ArrayBuffer | ArrayBufferView {
    const name: string = text();
    const size: number = count();
    function buffer(width: number): ArrayBuffer {
      const start: number = take(size * width);
      const copy: Uint8Array<ArrayBuffer> = new Uint8Array(bytes.subarray(start, offset));
      if (width !== 1 && new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1)
        for (let i: number = 0; i < copy.length; i += width)
          copy.subarray(i, i + width).reverse();
      return copy.buffer;
    }
    switch (name) {
      case "Uint8Array": return new Uint8Array(buffer(1));
      case "Uint8ClampedArray": return new Uint8ClampedArray(buffer(1));
      case "Int8Array": return new Int8Array(buffer(1));
      case "Int16Array": return new Int16Array(buffer(2));
      case "Uint16Array": return new Uint16Array(buffer(2));
      case "Int32Array": return new Int32Array(buffer(4));
      case "Uint32Array": return new Uint32Array(buffer(4));
      case "Float16Array": {
        const half: unknown = Reflect.get(globalThis, "Float16Array");
        if (typeof half !== "function")
          throw new TypeError("Half precision arrays are unavailable in this runtime");
        return Reflect.construct(half, [buffer(2)]) as ArrayBufferView;
      }
      case "Float32Array": return new Float32Array(buffer(4));
      case "Float64Array": return new Float64Array(buffer(8));
      case "BigInt64Array": return new BigInt64Array(buffer(8));
      case "BigUint64Array": return new BigUint64Array(buffer(8));
      case "ArrayBuffer": return buffer(1);
      case "DataView": return new DataView(buffer(1));
      default: throw new TypeError("Unknown compiler buffer");
    }
  }
  function read(): unknown {
    switch (view.getUint8(take(1))) {
      case 1: return undefined;
      case 2: return null;
      case 3: return false;
      case 4: return true;
      case 5: return view.getFloat64(take(8), true);
      case 6: return text();
      case 7: {
        const values: unknown[] = new Array(count());
        for (let i: number = 0; i < values.length; ++i)
          if (bytes[offset] === 0) ++offset;
          else values[i] = read();
        return values;
      }
      case 8: return binary();
      case 9: {
        const map: Map<unknown, unknown> = new Map();
        const size: number = count();
        for (let i: number = 0; i < size; ++i) map.set(read(), read());
        return map;
      }
      case 10: {
        const record: Record<string, unknown> = {};
        const size: number = count();
        for (let i: number = 0; i < size; ++i)
          Object.defineProperty(record, text(), {
            value: read(), writable: true, enumerable: true, configurable: true,
          });
        return record;
      }
      case 11: return BigInt(text());
      default: throw new TypeError("Unknown compiler value");
    }
  }
  const value: unknown = read();
  if (offset !== bytes.length) throw new RangeError("Trailing compiler data");
  return value;
}
