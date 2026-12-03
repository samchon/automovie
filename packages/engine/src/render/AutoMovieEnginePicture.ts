import type { IAutoMovieEncodePng } from "@automovie/interface";

import { AutoMovieEngineSha256DigestPattern } from "../validation/AutoMovieEngineSha256DigestPattern";

/** Public operations for Auto Movie Engine Picture. */
export namespace AutoMovieEnginePicture {
  /**
   * Admit a raw SHA-256 file digest: exactly 64 lowercase hexadecimal digits.
   *
   * Stored file digests, such as a delivery's `source.sha256`, omit the
   * `sha256:` scheme that content identities carry. Uppercase, prefixed and
   * non-string values are refused, so one digest has one spelling. Use
   * `AutoMovieEngineSha256DigestPattern` for prefixed content identities.
   */
  export function isRawSha256(value: unknown): value is string {
    return (
      typeof value === "string" &&
      value.length === 64 &&
      AutoMovieEngineSha256DigestPattern.test(`sha256:${value}`)
    );
  }

  /**
   * SHA-256 (FIPS 180-4) of a byte sequence, as `sha256:` and lowercase
   * hexadecimal, in synchronous pure TypeScript.
   *
   * The engine runs in the viewer's browser bundle as well as in Node, so it
   * cannot reach `node:crypto`, and `SubtleCrypto` is asynchronous and absent
   * outside a secure context. The transform is therefore written out with
   * 32-bit integer arithmetic normalized by `>>> 0`, so every platform produces
   * the digest `createHash("sha256")` produces for the same bytes. Whole blocks
   * are read straight from the input; only the final one or two padded blocks
   * are copied.
   *
   * @param bytes The bytes to digest; only read.
   * @returns `sha256:` followed by 64 lowercase hexadecimal digits.
   */
  export function digestAutoMovieBytes(bytes: Uint8Array): string {
    const state: Uint32Array = Uint32Array.from(INITIAL_STATE);
    const schedule: Uint32Array = new Uint32Array(64);
    const whole: number = Math.floor(bytes.length / 64);
    if (whole !== 0) {
      const input: DataView = new DataView(
        bytes.buffer,
        bytes.byteOffset,
        bytes.byteLength,
      );
      for (let block: number = 0; block < whole; ++block)
        compress(state, schedule, input, block * 64);
    }

    // Padding: the 0x80 terminator, zeroes, and the 64-bit big-endian bit
    // length, in one block when the tail leaves room for nine bytes, else two.
    const tail: number = bytes.length - whole * 64;
    const padded: Uint8Array = new Uint8Array(tail + 9 <= 64 ? 64 : 128);
    padded.set(bytes.subarray(whole * 64));
    padded[tail] = 0x80;
    const bits: number = bytes.length * 8;
    const view: DataView = new DataView(padded.buffer);
    view.setUint32(padded.length - 8, Math.floor(bits / 0x100000000));
    view.setUint32(padded.length - 4, bits >>> 0);
    for (let offset: number = 0; offset < padded.length; offset += 64)
      compress(state, schedule, view, offset);

    let hex: string = "sha256:";
    for (const word of state) hex += word.toString(16).padStart(8, "0");
    return hex;
  }

  /**
   * Encode raw 8-bit pixels as a PNG file in the padded base64 an
   * `IAutoMovieImage` carries, for an image code generates together with a
   * model.
   *
   * The file is a signature, `IHDR`, one `IDAT` and `IEND` (PNG, W3C second
   * edition, sections 5, 11.2): bit depth 8, non-interlaced, colour type 0, 4,
   * 2 or 6 for one to four channels, which is the subset engine admission and
   * the viewer decode. Each scanline takes filter type 0, and the zlib stream
   * (RFC 1950) holds the filtered bytes in stored deflate blocks of at most
   * 65,535 bytes (RFC 1951 section 3.2.4), with the Adler-32 of the
   * uncompressed data; each chunk ends in the CRC-32 of its type and data.
   * Stored blocks keep the encoder a few lines and the output a pure function
   * of the pixels, at the cost of no compression: the file is the raw size plus
   * about 0.1 percent. Base64 follows RFC 4648 section 4 without `Buffer` or
   * `btoa`, so the bytes are the same in Node and every browser.
   *
   * @param props.width Image width in pixels, a positive integer
   * @param props.height Image height in pixels, a positive integer
   * @param props.channels Samples per pixel: 1 grey, 2 grey and alpha, 3 RGB, 4
   *   RGBA
   * @param props.pixels Row-major samples, the first row first, `width * height
   *   * channels` bytes; only read
   * @returns Padded base64 of the PNG file, without a `data:` prefix
   * @throws {Error} When a dimension is not a positive integer, the channel
   *   count is not 1 to 4, or the pixel buffer has the wrong length
   */
  export function encodeAutoMoviePng(
    props: IAutoMovieEncodePng.IProps,
  ): string {
    const { width, height, channels, pixels } = props;
    if (width < 1)
      throw new Error(`png width must be a positive integer, got ${width}`);
    if (height < 1)
      throw new Error(`png height must be a positive integer, got ${height}`);
    if (![1, 2, 3, 4].includes(channels))
      throw new Error(`png channels must be 1 to 4, got ${channels}`);
    const stride: number = width * channels;
    if (pixels.length !== stride * height)
      throw new Error(
        `png pixels must hold ${stride * height} bytes, got ${pixels.length}`,
      );

    // filtered scanlines, each led by filter type 0
    const raw: Uint8Array = new Uint8Array((stride + 1) * height);
    for (let y: number = 0; y < height; ++y)
      raw.set(
        pixels.subarray(y * stride, (y + 1) * stride),
        y * (stride + 1) + 1,
      );

    // zlib: header, stored blocks, Adler-32
    const blocks: number = Math.max(1, Math.ceil(raw.length / 65535));
    const zlib: Uint8Array = new Uint8Array(2 + raw.length + 5 * blocks + 4);
    zlib[0] = 0x78;
    zlib[1] = 0x01;
    let at: number = 2;
    for (let b: number = 0; b < blocks; ++b) {
      const from: number = b * 65535;
      const length: number = Math.min(65535, raw.length - from);
      zlib[at++] = b === blocks - 1 ? 1 : 0;
      zlib[at++] = length & 0xff;
      zlib[at++] = length >>> 8;
      zlib[at++] = ~length & 0xff;
      zlib[at++] = (~length >>> 8) & 0xff;
      zlib.set(raw.subarray(from, from + length), at);
      at += length;
    }
    let a: number = 1;
    let s: number = 0;
    for (let i: number = 0; i < raw.length; ++i) {
      a = (a + raw[i]!) % 65521;
      s = (s + a) % 65521;
    }
    writeUint32(zlib, at, ((s << 16) | a) >>> 0);

    const header: Uint8Array = new Uint8Array(13);
    writeUint32(header, 0, width);
    writeUint32(header, 4, height);
    header[8] = 8;
    header[9] = COLOR_TYPES[channels - 1]!;
    const file: Uint8Array = concat([
      SIGNATURE,
      chunk("IHDR", header),
      chunk("IDAT", zlib),
      chunk("IEND", new Uint8Array(0)),
    ]);
    return base64(file);
  }

  /**
   * Encode a string as UTF-8 bytes without `TextEncoder`.
   *
   * `TextEncoder` is present in Node 22 and in every browser, but not in every
   * embedder the viewer is dropped into, and a digest that silently changes
   * when a polyfill differs is worse than a loop. Lone surrogates encode as
   * U+FFFD, which is what `TextEncoder` does, so an id carrying broken UTF-16
   * still digests identically on both sides.
   */
  export function utf8Bytes(text: string): number[] {
    const bytes: number[] = [];
    for (let index: number = 0; index < text.length; ++index) {
      let point: number = text.charCodeAt(index);
      if (point >= 0xd800 && point <= 0xdbff) {
        const low: number =
          index + 1 < text.length ? text.charCodeAt(index + 1) : 0;
        if (low >= 0xdc00 && low <= 0xdfff) {
          point = 0x10000 + ((point - 0xd800) << 10) + (low - 0xdc00);
          ++index;
        } else point = 0xfffd;
      } else if (point >= 0xdc00 && point <= 0xdfff) point = 0xfffd;
      if (point < 0x80) bytes.push(point);
      else if (point < 0x800)
        bytes.push(0xc0 | (point >> 6), 0x80 | (point & 63));
      else if (point < 0x10000)
        bytes.push(
          0xe0 | (point >> 12),
          0x80 | ((point >> 6) & 63),
          0x80 | (point & 63),
        );
      else
        bytes.push(
          0xf0 | (point >> 18),
          0x80 | ((point >> 12) & 63),
          0x80 | ((point >> 6) & 63),
          0x80 | (point & 63),
        );
    }
    return bytes;
  }

  /*
   * The first 32 bits of the fractional parts of the square roots of the first
   * eight primes.
   */
  const INITIAL_STATE: readonly number[] = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
    0x1f83d9ab, 0x5be0cd19,
  ];

  /*
   * The first 32 bits of the fractional parts of the cube roots of the first 64
   * primes.
   */
  const ROUND_CONSTANTS: Uint32Array = Uint32Array.from([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  /*
   * Rotate a 32-bit word right.
   */
  function rotate(value: number, bits: number): number {
    return (value >>> bits) | (value << (32 - bits));
  }

  /*
   * Run the 64 SHA-256 rounds over the 64-byte block at `offset`, updating
   * `state`.
   */
  function compress(
    state: Uint32Array,
    schedule: Uint32Array,
    bytes: DataView,
    offset: number,
  ): void {
    for (let word: number = 0; word < 16; ++word)
      schedule[word] = bytes.getUint32(offset + word * 4);
    for (let word: number = 16; word < 64; ++word) {
      const previous: number = schedule[word - 15]!;
      const ahead: number = schedule[word - 2]!;
      const s0: number =
        rotate(previous, 7) ^ rotate(previous, 18) ^ (previous >>> 3);
      const s1: number = rotate(ahead, 17) ^ rotate(ahead, 19) ^ (ahead >>> 10);
      schedule[word] = schedule[word - 16]! + s0 + schedule[word - 7]! + s1;
    }
    let a: number = state[0]!;
    let b: number = state[1]!;
    let c: number = state[2]!;
    let d: number = state[3]!;
    let e: number = state[4]!;
    let f: number = state[5]!;
    let g: number = state[6]!;
    let h: number = state[7]!;
    for (let round: number = 0; round < 64; ++round) {
      const s1: number = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
      const choose: number = (e & f) ^ (~e & g);
      const temp1: number =
        (h + s1 + choose + ROUND_CONSTANTS[round]! + schedule[round]!) >>> 0;
      const s0: number = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
      const majority: number = (a & b) ^ (a & c) ^ (b & c);
      const temp2: number = (s0 + majority) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    state[0] = state[0]! + a;
    state[1] = state[1]! + b;
    state[2] = state[2]! + c;
    state[3] = state[3]! + d;
    state[4] = state[4]! + e;
    state[5] = state[5]! + f;
    state[6] = state[6]! + g;
    state[7] = state[7]! + h;
  }

  /*
   * `\x89PNG\r\n\x1a\n`.
   */
  const SIGNATURE: Uint8Array = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);

  /*
   * PNG colour type for one to four channels: grey, grey-alpha, RGB, RGBA.
   */
  const COLOR_TYPES: readonly number[] = [0, 4, 2, 6];

  /*
   * Reflected CRC-32 table of polynomial 0xEDB88320 (PNG annex D).
   */
  const CRC_TABLE: Uint32Array = ((): Uint32Array => {
    const table: Uint32Array = new Uint32Array(256);
    for (let n: number = 0; n < 256; ++n) {
      let c: number = n;
      for (let k: number = 0; k < 8; ++k)
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    return table;
  })();

  /*
   * Base64 alphabet of RFC 4648 section 4.
   */
  const ALPHABET: string =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

  /*
   * One chunk: length, type, data and the CRC-32 of type and data.
   * Parameter type: Four-letter chunk type
   * Parameter data: Chunk data
   * Returns: The chunk's bytes
   */
  function chunk(type: string, data: Uint8Array): Uint8Array {
    const out: Uint8Array = new Uint8Array(12 + data.length);
    writeUint32(out, 0, data.length);
    for (let i: number = 0; i < 4; ++i) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    let crc: number = 0xffffffff;
    for (let i: number = 4; i < 8 + data.length; ++i)
      crc = CRC_TABLE[(crc ^ out[i]!) & 0xff]! ^ (crc >>> 8);
    writeUint32(out, 8 + data.length, (crc ^ 0xffffffff) >>> 0);
    return out;
  }

  /*
   * Write a big-endian unsigned 32-bit integer.
   * Parameter bytes: Target
   * Parameter at: Offset
   * Parameter value: Integer in `[0, 2^32)`
   */
  function writeUint32(bytes: Uint8Array, at: number, value: number): void {
    bytes[at] = (value >>> 24) & 0xff;
    bytes[at + 1] = (value >>> 16) & 0xff;
    bytes[at + 2] = (value >>> 8) & 0xff;
    bytes[at + 3] = value & 0xff;
  }

  /*
   * Concatenate byte arrays.
   * Parameter parts: Arrays in order
   * Returns: One new array
   */
  function concat(parts: Uint8Array[]): Uint8Array {
    const out: Uint8Array = new Uint8Array(
      parts.reduce((sum: number, p: Uint8Array): number => sum + p.length, 0),
    );
    let at: number = 0;
    for (const p of parts) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  }

  /*
   * Padded base64 of bytes.
   * Parameter bytes: Bytes to encode
   * Returns: The encoding
   */
  function base64(bytes: Uint8Array): string {
    const out: string[] = [];
    for (let i: number = 0; i < bytes.length; i += 3) {
      const a: number = bytes[i]!;
      const b: number = i + 1 < bytes.length ? bytes[i + 1]! : 0;
      const c: number = i + 2 < bytes.length ? bytes[i + 2]! : 0;
      const n: number = (a << 16) | (b << 8) | c;
      out.push(
        ALPHABET[(n >>> 18) & 63]! +
          ALPHABET[(n >>> 12) & 63]! +
          (i + 1 < bytes.length ? ALPHABET[(n >>> 6) & 63]! : "=") +
          (i + 2 < bytes.length ? ALPHABET[n & 63]! : "="),
      );
    }
    return out.join("");
  }
}
