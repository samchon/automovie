/**
 * Write plain data to bytes that differ whenever the data does.
 *
 * The bytes name each value's kind and length, keep the sign of zero, and list an
 * object's fields, a map's entries and a set's members in their own order. They
 * serve a digest and are never read back.
 *
 * @param reserve Hold each backing store before allocation. The caller owns
 *   the remaining hold until it finishes using the returned view.
 */
export function writePlainBytes(
  input: unknown,
  reserve?: (bytes: number) => () => void,
): Uint8Array<ArrayBuffer> {
  let bytes: Uint8Array<ArrayBuffer>;
  let view: DataView;
  let release: (() => void) | undefined;
  let at: number = 0;
  const encoder: TextEncoder = new TextEncoder();
  /** The bytes of each text so far: the objects of a list repeat their fields. */
  const texts: Map<string, Uint8Array> = new Map();
  const heldTexts: (() => void)[] | undefined = reserve && [];
  try {
    const initial: number = 1 << 12;
    release = reserve?.(initial);
    bytes = new Uint8Array(initial);
    view = new DataView(bytes.buffer);
    put(input);
    return bytes.subarray(0, at);
  } catch (error) {
    release?.();
    throw error;
  } finally {
    if (heldTexts) for (const drop of heldTexts) drop();
  }

  function room(size: number): void {
    if (at + size <= bytes.length) return;
    const capacity: number = Math.max(2 * bytes.length, at + size);
    const next = reserve?.(capacity);
    try {
      const wider: Uint8Array<ArrayBuffer> = new Uint8Array(capacity);
      wider.set(bytes);
      bytes = wider;
    } catch (error) {
      next?.();
      throw error;
    }
    release?.();
    release = next;
    view = new DataView(bytes.buffer);
  }

  function open(kind: number, length: number, size: number): void {
    room(9 + size);
    view.setUint8(at, kind);
    view.setFloat64(at + 1, length, true);
    at += 9;
  }

  function raw(data: Uint8Array): void {
    bytes.set(data, at);
    at += data.length;
  }

  function put(value: unknown): void {
    if (value === undefined) open(0, 0, 0);
    else if (value === null) open(1, 0, 0);
    else if (typeof value === "boolean") open(2, Number(value), 0);
    else if (typeof value === "number") open(3, value, 0);
    else if (typeof value === "string") {
      // TextEncoder replaces an unpaired surrogate with U+FFFD. Keep its code
      // units distinct, leaving well-formed strings in their original UTF-8.
      if (/[\ud800-\udfff]/u.test(value)) {
        open(11, value.length, 2 * value.length);
        for (let i = 0; i < value.length; ++i, at += 2)
          view.setUint16(at, value.charCodeAt(i), true);
        return;
      }
      let text: Uint8Array | undefined = texts.get(value);
      if (text === undefined) {
        if (reserve && heldTexts) {
          let length: number = 0;
          for (const scalar of value) {
            const code: number = scalar.codePointAt(0)!;
            length += code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4;
          }
          if (length) heldTexts.push(reserve(length));
        }
        texts.set(value, (text = encoder.encode(value)));
      }
      open(4, text.length, text.length);
      raw(text);
    } else if (ArrayBuffer.isView(value)) {
      put(value.constructor.name);
      open(5, value.byteLength, value.byteLength);
      raw(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
    } else if (Array.isArray(value)) {
      if (value.every(
        (one: unknown): one is number => typeof one === "number",
      )) {
        const drop = value.length ? reserve?.(value.length * Float64Array.BYTES_PER_ELEMENT) : undefined;
        try {
          const list: Float64Array = Float64Array.from(value);
          open(6, list.length, list.byteLength);
          raw(new Uint8Array(list.buffer));
        } finally {
          drop?.();
        }
        return;
      }
      open(7, value.length, 0);
      for (const one of value) put(one);
    } else if (value instanceof Map || value instanceof Set) {
      open(value instanceof Map ? 9 : 10, value.size, 0);
      for (const one of value) put(one);
    } else if (Object.prototype.toString.call(value) === "[object Object]") {
      const entries: [string, unknown][] = Object.entries(value as object);
      open(8, entries.length, 0);
      for (const [key, one] of entries) {
        put(key);
        put(one);
      }
    } else throw new Error(`${Object.prototype.toString.call(value)} is no plain data.`);
  }
}
