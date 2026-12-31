import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
});
