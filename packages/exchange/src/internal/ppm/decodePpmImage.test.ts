import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePpmImageDecodeOptions,
  IAutoMovieRgb8Image,
} from "@automovie/interface";

import { AutoMovieIngestPpmImage } from "../../image/AutoMovieIngestPpmImage";
import { decodePpmImage } from "./decodePpmImage";

describe("decodePpmImage", (): void => {
  const LIMITS: IAutoMoviePpmImageDecodeOptions = {
    maxPixels: 2,
    maxHeaderBytes: 100,
    transfer: "srgb",
  };

  function image(
    header: string,
    pixels: readonly number[] = [10, 35, 32, 0, 127, 255],
  ): Uint8Array {
    return Uint8Array.from([...new TextEncoder().encode(header), ...pixels]);
  }

  test("reads commented P6 headers and returns detached RGB pixels", (): void => {
    const bytes: Uint8Array = image("P6\n# RGB8 fixture\n2\t1\n255\n");
    const result: IAutoMovieRgb8Image = decodePpmImage(bytes, LIMITS);
    assert.deepEqual([result.width, result.height], [2, 1]);
    assert.deepEqual(Array.from(result.rgb8), [10, 35, 32, 0, 127, 255]);
    assert.equal(result.transfer, "srgb");

    bytes[bytes.length - 1] = 1;
    assert.equal(result.rgb8[5], 255);
  });

  test("counts the exact final delimiter and retains whitespace-like raster bytes", (): void => {
    const header: Uint8Array = new TextEncoder().encode("P6\n1 1\n255\n");
    const bytes: Uint8Array = new Uint8Array(header.length + 3);
    bytes.set(header);
    bytes.set([0x23, 0x20, 0x0a], header.length);
    const options: IAutoMoviePpmImageDecodeOptions = {
      maxHeaderBytes: header.length,
      maxPixels: 1,
      transfer: "srgb",
    };
    const decoded: IAutoMovieRgb8Image = decodePpmImage(bytes, options);
    assert.deepEqual(decoded.rgb8, Uint8Array.of(0x23, 0x20, 0x0a));
    assert.throws(
      (): ReturnType<typeof decodePpmImage> => decodePpmImage(bytes, { ...options, maxHeaderBytes: header.length - 1 }),
      /header budget/u,
    );
  });

  test("refuses unsupported headers and incomplete or trailing raster bytes", (): void => {
    const malformed: readonly [bytes: Uint8Array, reason: RegExp][] = [
      [image("P3\n2 1\n255\n"), /raw P6/u],
      [image("P6\n1 1\n65535\n"), /maxval 65535; decode returns/u],
      [image("P6\n2 1\n65536\n"), /from 1 to 65535/u],
      [image("P6\n2x 1\n255\n"), /decimal integer tokens/u],
      [image("P6\n0 1\n255\n"), /dimensions/u],
      [image("P6\n2 1\n255#comment\n"), /whitespace delimiter/u],
      [new Uint8Array([80, 54, 10, 35]), /header is truncated/u],
      [new Uint8Array([80, 54]), /raw P6/u],
      [image("P6\n2 1\n255\n", [1]), /one complete raster/u],
      [image("P6\n2 1\n255\n", [1, 2, 3, 4, 5, 6, 7]), /trailing bytes/u],
    ];
    for (const [bytes, reason] of malformed)
      assert.throws((): ReturnType<typeof decodePpmImage> => decodePpmImage(bytes, LIMITS), reason);
  });

  test("keeps samples of two bytes and any maximum as stored", (): void => {
    const [depth]: AutoMovieIngestPpmImage.IImage[] = AutoMovieIngestPpmImage.decodeAll(
      image("P6\n1 1\n1023\n", [0, 7, 1, 0, 3, 255]),
      LIMITS,
    );
    assert.equal(depth!.maximum, 1023);
    assert.deepEqual(depth!.samples, Uint16Array.of(7, 256, 1023));
    assert.throws(
      (): unknown => AutoMovieIngestPpmImage.decodeAll(image("P6\n1 1\n100\n", [0, 101, 0]), LIMITS),
      /sample 1 of pixel 0, 0 is 101, above the maxval 100/u,
    );
  });

  test("reads the images of one file in order within one pixel budget", (): void => {
    const pair: Uint8Array = image("P6 1 1 255\n", [1, 2, 3, ...image("P6 1 1 255\n", [4, 5, 6])]);
    assert.deepEqual(
      AutoMovieIngestPpmImage.decodeAll(pair, LIMITS).map(({ samples }): number[] => [...samples]),
      [[1, 2, 3], [4, 5, 6]],
    );
    assert.throws((): unknown => AutoMovieIngestPpmImage.decodeAll(pair, { ...LIMITS, maxPixels: 1 }));
  });

  test("refuses a header number past safe integer precision", (): void => {
    assert.throws(
      (): ReturnType<typeof decodePpmImage> => decodePpmImage(image("P6\n9007199254740992 1\n255\n"), LIMITS),
      /safe integer precision/u,
    );
  });

  test("enforces header and pixel budgets", (): void => {
    const bytes: Uint8Array = image("P6\n2 1\n255\n");
    const budgets: readonly [options: IAutoMoviePpmImageDecodeOptions, reason: RegExp][] = [
      [{ ...LIMITS, maxPixels: 1 }, /exceed maxPixels/u],
      [{ ...LIMITS, maxHeaderBytes: 5 }, /exceeds maxHeaderBytes/u],
      [{ ...LIMITS, maxPixels: 0 }, /positive pixel and header budgets/u],
      [{ ...LIMITS, maxHeaderBytes: 0 }, /positive pixel and header budgets/u],
    ];
    for (const [options, reason] of budgets)
      assert.throws((): ReturnType<typeof decodePpmImage> => decodePpmImage(bytes, options), reason);
    assert.throws(
      (): ReturnType<typeof decodePpmImage> => decodePpmImage(image("P6\n3 1\n255\n"), LIMITS),
      /exceed maxPixels/u,
    );
  });
});
