const IS_LITTLE_ENDIAN: boolean = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
const TEXT_CHUNK_SIZE: number = 4096;

// Decode only private, digest-verified records produced by encode.
export function decode(bytes: Uint8Array): unknown {
  const view: DataView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset: number = 0;
  let scratch: number[] | undefined;
  function take(size: number): number {
    if (!Number.isSafeInteger(size) || size < 0 || size > bytes.length - offset)
      throw new RangeError("Truncated compiler data");
    offset += size;
    return offset - size;
  }
  function count(): number {
    if (offset + 8 > bytes.length) throw new RangeError("Truncated compiler data");
    const size: number = view.getFloat64(offset, true);
    offset += 8;
    if (!Number.isSafeInteger(size) || size < 0 || size > bytes.length - offset)
      throw new RangeError("Invalid compiler data length");
    return size;
  }
  function text(): string {
    const size: number = count();
    const start: number = take(size * 2);
    if (size === 0) return "";
    if (size <= 8) {
      const c0: number = bytes[start]! | (bytes[start + 1]! << 8);
      if (size === 1) return String.fromCharCode(c0);
      const c1: number = bytes[start + 2]! | (bytes[start + 3]! << 8);
      if (size === 2) return String.fromCharCode(c0, c1);
      const c2: number = bytes[start + 4]! | (bytes[start + 5]! << 8);
      if (size === 3) return String.fromCharCode(c0, c1, c2);
      const c3: number = bytes[start + 6]! | (bytes[start + 7]! << 8);
      if (size === 4) return String.fromCharCode(c0, c1, c2, c3);
      const c4: number = bytes[start + 8]! | (bytes[start + 9]! << 8);
      if (size === 5) return String.fromCharCode(c0, c1, c2, c3, c4);
      const c5: number = bytes[start + 10]! | (bytes[start + 11]! << 8);
      if (size === 6) return String.fromCharCode(c0, c1, c2, c3, c4, c5);
      const c6: number = bytes[start + 12]! | (bytes[start + 13]! << 8);
      if (size === 7) return String.fromCharCode(c0, c1, c2, c3, c4, c5, c6);
      const c7: number = bytes[start + 14]! | (bytes[start + 15]! << 8);
      return String.fromCharCode(c0, c1, c2, c3, c4, c5, c6, c7);
    }
    if (size <= TEXT_CHUNK_SIZE) {
      const codes: number[] = new Array<number>(size);
      let p: number = start;
      for (let i: number = 0; i < size; ++i, p += 2)
        codes[i] = bytes[p]! | (bytes[p + 1]! << 8);
      return String.fromCharCode(...codes);
    }
    const fullChunk: number[] = scratch ?? (scratch = new Array<number>(TEXT_CHUNK_SIZE));
    let result: string = "";
    let p: number = start;
    let remaining: number = size;
    while (remaining >= TEXT_CHUNK_SIZE) {
      for (let i: number = 0; i < TEXT_CHUNK_SIZE; ++i, p += 2)
        fullChunk[i] = bytes[p]! | (bytes[p + 1]! << 8);
      result += String.fromCharCode(...fullChunk);
      remaining -= TEXT_CHUNK_SIZE;
    }
    if (remaining > 0) {
      const tail: number[] = new Array<number>(remaining);
      for (let i: number = 0; i < remaining; ++i, p += 2)
        tail[i] = bytes[p]! | (bytes[p + 1]! << 8);
      result += String.fromCharCode(...tail);
    }
    return result;
  }
  function binary(): ArrayBuffer | ArrayBufferView {
    const name: string = text();
    const size: number = count();
    function buffer(width: number): ArrayBuffer {
      const start: number = take(size * width);
      const copy: Uint8Array<ArrayBuffer> = bytes.slice(start, offset);
      if (width !== 1 && !IS_LITTLE_ENDIAN)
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
    if (offset >= bytes.length) throw new RangeError("Truncated compiler data");
    switch (bytes[offset++]!) {
      case 1: return undefined;
      case 2: return null;
      case 3: return false;
      case 4: return true;
      case 5: {
        if (offset + 8 > bytes.length) throw new RangeError("Truncated compiler data");
        const number: number = view.getFloat64(offset, true);
        offset += 8;
        return number;
      }
      case 6: return text();
      case 7: {
        // The list grows as it is read. Nested lists could each claim all bytes that are left.
        const values: unknown[] = [];
        const size: number = count();
        for (let i: number = 0; i < size; ++i)
          if (bytes[offset] === 0) {
            ++offset;
            values.length = i + 1;
          } else values.push(read());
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
        for (let i: number = 0; i < size; ++i) {
          const key: string = text();
          const val: unknown = read();
          if (key === "__proto__") {
            Object.defineProperty(record, key, {
              value: val, writable: true, enumerable: true, configurable: true,
            });
          } else {
            record[key] = val;
          }
        }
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
