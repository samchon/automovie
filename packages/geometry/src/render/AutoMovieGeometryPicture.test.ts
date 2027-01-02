import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { deflateSync, inflateSync } from "node:zlib";
import { describe, test } from "vitest";

import { AutoMovieGeometryPicture } from "./AutoMovieGeometryPicture";

describe("AutoMovieGeometryPicture", (): void => {
  test("isRawSha256 admits exactly 64 lowercase hex digits and rejects prefixed, uppercase, short, and non-string values", (): void => {
    const valid: string = "a".repeat(64);
    assert.equal(AutoMovieGeometryPicture.isRawSha256(valid), true);
    assert.equal(AutoMovieGeometryPicture.isRawSha256(`sha256:${valid}`), false);
    assert.equal(AutoMovieGeometryPicture.isRawSha256("A".repeat(64)), false);
    assert.equal(AutoMovieGeometryPicture.isRawSha256("a".repeat(63)), false);
    assert.equal(AutoMovieGeometryPicture.isRawSha256("a".repeat(65)), false);
    assert.equal(AutoMovieGeometryPicture.isRawSha256("g".repeat(64)), false);
    assert.equal(AutoMovieGeometryPicture.isRawSha256(null), false);
    assert.equal(AutoMovieGeometryPicture.isRawSha256(42), false);
  });

  test("digestAutoMovieBytes matches node:crypto SHA-256 across empty, 55/56/63/64/65-byte boundaries without mutating input", (): void => {
    for (const length of [0, 3, 55, 56, 63, 64, 65, 130]) {
      const bytes: Uint8Array = new Uint8Array(length);
      for (let i: number = 0; i < length; ++i) bytes[i] = (i * 37 + 11) & 0xff;
      const before: Uint8Array = bytes.slice();
      const expected: string = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
      assert.equal(AutoMovieGeometryPicture.digestAutoMovieBytes(bytes), expected);
      assert.deepEqual(bytes, before);
    }
  });

  test("encodeAutoMoviePng encodes 1-4 channel PNGs deterministically and refuses invalid dimensions, channels, or buffer length", (): void => {
    const pngSignature: number[] = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    for (const channels of [1, 2, 3, 4] as const) {
      const pixels: Uint8Array = new Uint8Array(2 * 3 * channels);
      for (let i: number = 0; i < pixels.length; ++i) pixels[i] = (i * 19 + 7) & 0xff;
      const first: string = AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: 2,
        height: 3,
        channels,
        pixels,
      });
      const second: string = AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: 2,
        height: 3,
        channels,
        pixels,
      });
      assert.equal(first, second);
      const raw: Buffer = Buffer.from(first, "base64");
      assert.deepEqual(Array.from(raw.subarray(0, 8)), pngSignature);
      assert.equal(raw.subarray(12, 16).toString("ascii"), "IHDR");
      assert.equal(raw.readUInt32BE(16), 2);
      assert.equal(raw.readUInt32BE(20), 3);
      assert.equal(raw.subarray(raw.length - 8, raw.length - 4).toString("ascii"), "IEND");
    }
    assert.throws(() =>
      AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: 0,
        height: 1,
        channels: 4,
        pixels: new Uint8Array(0),
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: 2,
        height: 2,
        channels: 3,
        pixels: new Uint8Array(4),
      }),
    );
  });

  test("utf8Bytes encodes ASCII, multi-byte scalars, surrogate pairs, and lone surrogates (U+FFFD) identically to Buffer.from", (): void => {
    for (const sample of ["", "abc", "é", "가", "😀", "\uD800", "\uDC00", "a\uD800\uDC00b\uD800c"]) {
      assert.deepEqual(
        AutoMovieGeometryPicture.utf8Bytes(sample),
        Array.from(Buffer.from(sample, "utf8")),
      );
    }
  });

  test("round-trips 2x2 pixels through an independent inflater and CRC check, with corrupt controls and refusals", (): void => {
    const crcTable: Uint32Array = new Uint32Array(256);
    for (let n = 0; n < 256; ++n) {
      let c: number = n;
      for (let k = 0; k < 8; ++k) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
    const crc32 = (bytes: Uint8Array): number => {
      let c: number = 0xffffffff;
      for (const b of bytes) c = crcTable[(c ^ b) & 0xff]! ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    };
    const colorType: readonly number[] = [0, 4, 2, 6];
    const decode = (base64: string): { width: number; height: number; channels: number; pixels: number[] } => {
      const raw: Buffer = Buffer.from(base64, "base64");
      assert.deepEqual(Array.from(raw.subarray(0, 8)), [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      let at: number = 8;
      let width: number = 0, height: number = 0, channels: number = 0;
      const idat: number[] = [];
      while (at < raw.length) {
        const length: number = raw.readUInt32BE(at);
        const type: string = raw.subarray(at + 4, at + 8).toString("ascii");
        const data: Buffer = raw.subarray(at + 8, at + 8 + length);
        const crc: number = raw.readUInt32BE(at + 8 + length);
        assert.equal(crc, crc32(raw.subarray(at + 4, at + 8 + length)), `CRC ${type}`);
        if (type === "IHDR") {
          width = data.readUInt32BE(0);
          height = data.readUInt32BE(4);
          assert.equal(data[8], 8, "bit depth");
          channels = colorType.indexOf(data[9]!) + 1;
          assert.ok(channels >= 1 && channels <= 4, "color type");
          assert.equal(data[10], 0, "compression");
          assert.equal(data[11], 0, "filter");
          assert.equal(data[12], 0, "interlace");
        } else if (type === "IDAT") idat.push(...data);
        at += 12 + length;
      }
      const inflated: Buffer = inflateSync(Uint8Array.from(idat));
      const stride: number = width * channels;
      assert.equal(inflated.length, height * (stride + 1), "exact inflated length");
      const pixels: number[] = [];
      for (let row = 0; row < height; ++row) {
        assert.equal(inflated[row * (stride + 1)], 0, "filter type");
        for (let k = 0; k < stride; ++k) pixels.push(inflated[row * (stride + 1) + 1 + k]!);
      }
      return { width, height, channels, pixels };
    };
    for (const channels of [1, 2, 3, 4] as const) {
      const pixels: Uint8Array = Uint8Array.from({ length: 4 * channels }, (_, i) => i + 1);
      const expectedPixels: number[] = Array.from(pixels);
      const base64: string = AutoMovieGeometryPicture.encodeAutoMoviePng({ width: 2, height: 2, channels, pixels });
      const decoded = decode(base64);
      assert.deepEqual([decoded.width, decoded.height, decoded.channels, decoded.pixels], [2, 2, channels, expectedPixels]);
      // Widths 1 through 8 preserve their literal pixels at the same channel count.
      for (let width = 1; width <= 8; ++width) {
        const rowPixels: Uint8Array = Uint8Array.from({ length: width * channels }, (_, i) => (i * 37 + 11) & 0xff);
        const round = decode(AutoMovieGeometryPicture.encodeAutoMoviePng({ width, height: 1, channels, pixels: rowPixels }));
        assert.deepEqual(round.pixels, Array.from(rowPixels));
      }
    }
    const good: string = AutoMovieGeometryPicture.encodeAutoMoviePng({
      width: 2, height: 2, channels: 3, pixels: new Uint8Array([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120]),
    });
    const rawGood: Buffer = Buffer.from(good, "base64");
    // Corrupt a checksum separately: the independent CRC check rejects it.
    const badChecksum: Buffer = Buffer.from(rawGood);
    const idatAt: number = badChecksum.indexOf(Buffer.from("IDAT", "ascii"));
    badChecksum[idatAt + 4 + badChecksum.readUInt32BE(idatAt - 4) + 3] ^= 0x01;
    assert.throws(() => decode(badChecksum.toString("base64")), /CRC/);
    // Corrupt one inflated pixel and independently re-encode the IDAT chunk with deflateSync,
    // so valid compression changes cannot break the control.
    const idatLength: number = rawGood.readUInt32BE(idatAt - 4);
    const originalIdat: Buffer = rawGood.subarray(idatAt + 4, idatAt + 4 + idatLength);
    const inflatedOriginal: Buffer = inflateSync(originalIdat);
    assert.equal(inflatedOriginal.length, 2 * (2 * 3 + 1));
    const inflatedBad: Buffer = Buffer.from(inflatedOriginal);
    inflatedBad[1] ^= 0x01;
    const compressedBad: Buffer = deflateSync(inflatedBad);
    const badChunk: Buffer = Buffer.alloc(12 + compressedBad.length);
    badChunk.writeUInt32BE(compressedBad.length, 0);
    badChunk.write("IDAT", 4, "ascii");
    compressedBad.copy(badChunk, 8);
    badChunk.writeUInt32BE(crc32(badChunk.subarray(4, 8 + compressedBad.length)), 8 + compressedBad.length);
    const badPixel: Buffer = Buffer.concat([
      rawGood.subarray(0, idatAt - 4),
      badChunk,
      rawGood.subarray(idatAt + 4 + idatLength + 4),
    ]);
    const decodedBad = decode(badPixel.toString("base64"));
    assert.notDeepEqual(decodedBad.pixels, [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120]);
    // Refusal reasons for finite invalid dimensions, channels and buffer lengths.
    assert.throws(() => AutoMovieGeometryPicture.encodeAutoMoviePng({ width: 0, height: 1, channels: 1, pixels: new Uint8Array(0) }), /png width must be a positive integer/);
    assert.throws(() => AutoMovieGeometryPicture.encodeAutoMoviePng({ width: 1.5, height: 1, channels: 1, pixels: new Uint8Array(2) }), /png width must be a positive integer/);
    assert.throws(() => AutoMovieGeometryPicture.encodeAutoMoviePng({ width: 1, height: -1, channels: 1, pixels: new Uint8Array(0) }), /png height must be a positive integer/);
    assert.throws(() => (AutoMovieGeometryPicture.encodeAutoMoviePng as unknown as (props: unknown) => string)({
      width: 1, height: 1, channels: 5, pixels: new Uint8Array(5),
    }), /png channels must be 1 to 4/);
    assert.throws(() => AutoMovieGeometryPicture.encodeAutoMoviePng({ width: 2, height: 2, channels: 3, pixels: new Uint8Array(4) }), /png pixels must hold 12 bytes/);
  });
});
