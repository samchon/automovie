
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { test } from "vitest";
import { encodePng } from "./encodePng";

const decode = (text: string): Uint8Array => Uint8Array.from(atob(text), (c: string): number => c.charCodeAt(0));

/** Independent bitwise IEEE 802.3 CRC-32 oracle (no shared table with production). */
function oracleCrc32(bytes: Uint8Array): number {
  let crc: number = 0xffffffff;
  for (let i: number = 0; i < bytes.length; ++i) {
    crc ^= bytes[i]!;
    for (let bit: number = 0; bit < 8; ++bit)
      crc = (crc & 1) !== 0 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

void test("writes the signature, the IHDR facts and a stored zlib stream", () => {
  const file = decode(encodePng({ width: 2, height: 1, channels: 3, pixels: new Uint8Array([1, 2, 3, 4, 5, 6]) }));
  const view = new DataView(file.buffer);
  assert.deepEqual([...file.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(String.fromCharCode(...file.subarray(12, 16)), "IHDR");
  assert.equal(view.getUint32(16), 2);
  assert.equal(view.getUint32(20), 1);
  assert.equal(file[24], 8);
  assert.equal(file[25], 2);
  // IDAT: zlib header 78 01, one final stored block of 7 bytes, filter 0 then the row.
  assert.equal(String.fromCharCode(...file.subarray(37, 41)), "IDAT");
  assert.deepEqual([...file.subarray(41, 41 + 2 + 5 + 7)], [0x78, 0x01, 1, 7, 0, 0xf8, 0xff, 0, 1, 2, 3, 4, 5, 6]);
  // Adler-32 of [0,1,2,3,4,5,6]: a = 22, b = 63.
  assert.equal(view.getUint32(41 + 14), (63 << 16) | 22);
  assert.deepEqual([...file.subarray(file.length - 8)], [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
});

void test("maps one to four channels to grey, grey-alpha, RGB and RGBA", () => {
  for (const [channels, type] of [[1, 0], [2, 4], [3, 2], [4, 6]] as const)
    assert.equal(decode(encodePng({ width: 1, height: 1, channels, pixels: new Uint8Array(channels) }))[25], type);
});

void test("refuses non-integer, non-positive, non-finite dimensions before reading pixels", () => {
  const poisoned = (len: number): Uint8Array =>
    new Proxy(new Uint8Array(len), {
      get(target: Uint8Array, prop: string | symbol, receiver: unknown): unknown {
        if (prop === "subarray" || (typeof prop === "string" && /^\d+$/.test(prop)))
          throw new Error(`unexpected pixel access: ${String(prop)}`);
        const value: unknown = Reflect.get(target, prop, receiver);
        return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(target) : value;
      },
    });
  assert.throws(() => encodePng({ width: 0, height: 1, channels: 1, pixels: poisoned(0) }), /width/);
  assert.throws(() => encodePng({ width: 1.5, height: 1, channels: 2, pixels: poisoned(3) }), /width/);
  assert.throws(() => encodePng({ width: Number.NaN, height: 1, channels: 1, pixels: poisoned(1) }), /width/);
  assert.throws(() => encodePng({ width: Infinity, height: 1, channels: 1, pixels: poisoned(1) }), /width/);
  assert.throws(() => encodePng({ width: Number.MAX_SAFE_INTEGER + 1, height: 1, channels: 1, pixels: poisoned(1) }), /width/);
  assert.throws(() => encodePng({ width: 1, height: 0, channels: 1, pixels: poisoned(0) }), /height/);
  assert.throws(() => encodePng({ width: 2, height: 1.5, channels: 1, pixels: poisoned(3) }), /height/);
  assert.throws(() => encodePng({ width: 1, height: Number.NaN, channels: 1, pixels: poisoned(1) }), /height/);
  assert.throws(() => encodePng({ width: 1, height: Infinity, channels: 1, pixels: poisoned(1) }), /height/);
  assert.throws(() => encodePng({ width: 1, height: Number.MAX_SAFE_INTEGER + 1, channels: 1, pixels: poisoned(1) }), /height/);
  assert.throws(() => encodePng({ width: 1, height: 1, channels: 5 as 4, pixels: poisoned(5) }), /channels/);
  assert.throws(() => encodePng({ width: 2, height: 2, channels: 1, pixels: new Uint8Array(3) }), /4 bytes, got 3/);
});

void test("encodes multi-block and Adler-NMAX boundary streams with exact CRC, inflate, BFINAL, file length, and single-pass reads", () => {
  // Cover Adler-32 NMAX boundaries (raw R = 5551/5552/5553), 65535-byte deflate block
  // boundaries (R = 65534/65535/65536), block ending on a filter byte (rowBytes=32767, height=3),
  // and mid-row block split (rowBytes=32768, height=2).
  const cases: readonly [width: number, height: number, channels: 1 | 2 | 3 | 4][] = [
    [5550, 1, 1],
    [5551, 1, 1],
    [5552, 1, 1],
    [65533, 1, 1],
    [65534, 1, 1],
    [65535, 1, 1],
    [32766, 3, 1],
    [32767, 2, 1],
  ];
  for (const [width, height, channels] of cases) {
    const stride: number = width * channels;
    const pixelBytes: number = stride * height;
    const rawLength: number = (stride + 1) * height;
    const blocks: number = Math.ceil(rawLength / 65535);
    const backing: Uint8Array = new Uint8Array(pixelBytes + 32).fill(0xee);
    const slice: Uint8Array = backing.subarray(11, 11 + pixelBytes);
    for (let i: number = 0; i < pixelBytes; ++i) slice[i] = (i * 53 + 7) & 0xff;
    const windows: [number, number][] = [];
    const tracked: Uint8Array = new Proxy(slice, {
      get(target: Uint8Array, prop: string | symbol): unknown {
        if (prop === "subarray") {
          return (start?: number, end?: number): Uint8Array => {
            const s: number = start ?? 0;
            const e: number = end ?? target.length;
            windows.push([s, e]);
            return target.subarray(s, e);
          };
        }
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(target) : value;
      },
    });

    const file: Uint8Array = decode(encodePng({ width, height, channels, pixels: tracked }));
    // Exact file length: signature(8) + IHDR(25) + IDAT(12 + 2 + R + 5*blocks + 4) + IEND(12) = 63 + R + 5*blocks.
    assert.equal(file.length, 63 + rawLength + 5 * blocks);

    // Every subarray window must be contiguous, cover [0, pixelBytes) once, and stay <= height + blocks - 1.
    assert.ok(windows.length <= height + blocks - 1, `${windows.length} > ${height + blocks - 1}`);
    let cursor: number = 0;
    for (const [s, e] of windows) {
      assert.equal(s, cursor);
      assert.ok(e > s);
      cursor = e;
    }
    assert.equal(cursor, pixelBytes);
    // Sentinel bytes outside the pixel subarray remain untouched.
    for (let i: number = 0; i < 11; ++i) assert.equal(backing[i], 0xee);
    for (let i: number = 11 + pixelBytes; i < backing.length; ++i) assert.equal(backing[i], 0xee);

    // Independently verify every chunk CRC-32 and stored deflate block framing.
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
    let pos: number = 8;
    let idatData: Uint8Array | undefined;
    const chunkTypes: string[] = [];
    while (pos < file.length) {
      const len: number = view.getUint32(pos);
      const type: string = String.fromCharCode(...file.subarray(pos + 4, pos + 8));
      chunkTypes.push(type);
      const expectedCrc: number = oracleCrc32(file.subarray(pos + 4, pos + 8 + len));
      assert.equal(view.getUint32(pos + 8 + len), expectedCrc, `CRC mismatch in ${type}`);
      if (type === "IDAT") idatData = file.subarray(pos + 8, pos + 8 + len);
      pos += 12 + len;
    }
    assert.deepEqual(chunkTypes, ["IHDR", "IDAT", "IEND"]);
    assert.ok(idatData !== undefined);

    // Verify stored block headers: LEN/NLEN complement and BFINAL === 1 strictly on the final block.
    let zPos: number = 2;
    let seenBlocks: number = 0;
    while (zPos < idatData.length - 4) {
      const header: number = idatData[zPos]!;
      const len: number = idatData[zPos + 1]! | (idatData[zPos + 2]! << 8);
      const nlen: number = idatData[zPos + 3]! | (idatData[zPos + 4]! << 8);
      assert.equal((len ^ nlen) & 0xffff, 0xffff);
      const isLast: boolean = zPos + 5 + len === idatData.length - 4;
      assert.equal(header, isLast ? 1 : 0);
      zPos += 5 + len;
      ++seenBlocks;
    }
    assert.equal(seenBlocks, blocks);

    // Independently inflate IDAT and verify every filter byte is 0 and every pixel byte matches.
    const inflated: Uint8Array = inflateSync(idatData);
    assert.equal(inflated.length, rawLength);
    for (let row: number = 0; row < height; ++row) {
      const rowStart: number = row * (stride + 1);
      assert.equal(inflated[rowStart], 0);
      for (let col: number = 0; col < stride; ++col)
        assert.equal(inflated[rowStart + 1 + col], slice[row * stride + col]);
    }
  }
});

/** Independent single-byte RFC 1950 Adler-32 oracle. */
function oracleAdler32(bytes: Uint8Array): number {
  let a: number = 1;
  let b: number = 0;
  for (let i: number = 0; i < bytes.length; ++i) {
    a = (a + bytes[i]!) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

/** Independent reference stored-DEFLATE PNG encoder using bitwise CRC-32 and byte Adler-32. */
function referenceEncodePng(
  width: number,
  height: number,
  channels: 1 | 2 | 3 | 4,
  pixels: Uint8Array,
): Uint8Array {
  const colorTypes: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 4, 3: 2, 4: 6 };
  const stride: number = width * channels;
  const raw: Uint8Array = new Uint8Array(height * (stride + 1));
  for (let y: number = 0; y < height; ++y) {
    raw[y * (stride + 1)] = 0;
    raw.set(pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const blocks: number = Math.max(1, Math.ceil(raw.length / 65535));
  const idat: Uint8Array = new Uint8Array(2 + blocks * 5 + raw.length + 4);
  idat[0] = 0x78;
  idat[1] = 0x01;
  let dst: number = 2;
  let src: number = 0;
  for (let b: number = 0; b < blocks; ++b) {
    const len: number = Math.min(65535, raw.length - src);
    idat[dst++] = b + 1 === blocks ? 1 : 0;
    idat[dst++] = len & 0xff;
    idat[dst++] = (len >>> 8) & 0xff;
    const nlen: number = len ^ 0xffff;
    idat[dst++] = nlen & 0xff;
    idat[dst++] = (nlen >>> 8) & 0xff;
    idat.set(raw.subarray(src, src + len), dst);
    dst += len;
    src += len;
  }
  const adler: number = oracleAdler32(raw);
  idat[dst++] = (adler >>> 24) & 0xff;
  idat[dst++] = (adler >>> 16) & 0xff;
  idat[dst++] = (adler >>> 8) & 0xff;
  idat[dst++] = adler & 0xff;
  const chunk = (type: string, data: Uint8Array): Uint8Array => {
    const out: Uint8Array = new Uint8Array(12 + data.length);
    const v: DataView = new DataView(out.buffer);
    v.setUint32(0, data.length);
    for (let i: number = 0; i < 4; ++i) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    v.setUint32(8 + data.length, oracleCrc32(out.subarray(4, 8 + data.length)));
    return out;
  };
  const ihdrData: Uint8Array = new Uint8Array(13);
  const iv: DataView = new DataView(ihdrData.buffer);
  iv.setUint32(0, width);
  iv.setUint32(4, height);
  ihdrData[8] = 8;
  ihdrData[9] = colorTypes[channels];
  const sig: Uint8Array = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  const c1: Uint8Array = chunk("IHDR", ihdrData);
  const c2: Uint8Array = chunk("IDAT", idat);
  const c3: Uint8Array = chunk("IEND", new Uint8Array(0));
  const out: Uint8Array = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
  out.set(sig, 0);
  out.set(c1, sig.length);
  out.set(c2, sig.length + c1.length);
  out.set(c3, sig.length + c1.length + c2.length);
  return out;
}

void test("slice-by-8 CRC-32 and 4-byte Adler-32 match full reference PNG bytes across channels, residues 0..7, and window boundaries", () => {
  // Cover every channel count (1, 2, 3, 4), CRC-32 mod-8 / Adler-32 mod-4 residues,
  // and payload lengths straddling ADLER_NMAX (5552±1) and MAX_STORED (65535±1).
  for (let width: number = 1; width <= 16; ++width) {
    for (const channels of [1, 2, 3, 4] as const) {
      const pixels: Uint8Array = new Uint8Array(width * 2 * channels);
      for (let i: number = 0; i < pixels.length; ++i) pixels[i] = (i * 97 + width * 13 + 5) & 0xff;
      const actual: Uint8Array = decode(encodePng({ width, height: 2, channels, pixels }));
      const expected: Uint8Array = referenceEncodePng(width, 2, channels, pixels);
      assert.deepEqual(actual, expected);
    }
  }
  for (const rawTarget of [5551, 5552, 5553, 65534, 65535, 65536] as const) {
    // 1-row grayscale image has raw length = width + 1.
    const width: number = rawTarget - 1;
    const pixels: Uint8Array = new Uint8Array(width);
    for (let i: number = 0; i < width; ++i) pixels[i] = (i * 131 + 17) & 0xff;
    const actual: Uint8Array = decode(encodePng({ width, height: 1, channels: 1, pixels }));
    const expected: Uint8Array = referenceEncodePng(width, 1, 1, pixels);
    assert.deepEqual(actual, expected);
  }
});
