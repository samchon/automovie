import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";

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

  function paths(result: AutoMovieIngestPpmImage.IImage | AutoMovieIngestPpmImage.IRgb8Image): string[] {
    return (result.findings ?? []).map(({ path }): string => path);
  }

  test("reads commented P6 headers and returns detached RGB pixels", (): void => {
    const bytes: Uint8Array = image("P6\n# RGB8 fixture\n2\t1\n255\n");
    const result: AutoMovieIngestPpmImage.IRgb8Image = decodePpmImage(bytes, LIMITS);
    assert.deepEqual([result.width, result.height], [2, 1]);
    assert.deepEqual(Array.from(result.rgb8), [10, 35, 32, 0, 127, 255]);
    assert.equal(result.transfer, "srgb");
    assert.equal("findings" in result, false);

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
    assert.deepEqual(decodePpmImage(bytes, options).rgb8, Uint8Array.of(0x23, 0x20, 0x0a));
    assert.throws(
      (): unknown => decodePpmImage(bytes, { ...options, maxHeaderBytes: header.length - 1 }),
      /exceeds maxHeaderBytes/u,
    );
  });

  test("refuses a file without a P6 header it can read", (): void => {
    const malformed: readonly [bytes: Uint8Array, reason: RegExp][] = [
      [image("P3\n2 1\n255\n"), /byte 0: No raw P6 image/u],
      [image("P6\n2 1\n65536\n"), /from 1 to 65535/u],
      [image("P6\n2x 1\n255\n"), /decimal integer tokens/u],
      [image("P6\n0 1\n255\n"), /0 by 1 pixels/u],
      [image("P6\n2 1\n255#comment\n"), /whitespace delimiter/u],
      [image("P6\n9007199254740992 1\n255\n"), /safe integer precision/u],
      [new Uint8Array([80, 54, 10, 35]), /header is truncated/u],
      [new Uint8Array([80, 54]), /No raw P6 image/u],
    ];
    for (const [bytes, reason] of malformed)
      assert.throws((): unknown => decodePpmImage(bytes, LIMITS), reason);
  });

  test("fills missing pixels with black and leaves surplus bytes", (): void => {
    const lacking: AutoMovieIngestPpmImage.IRgb8Image = decodePpmImage(image("P6\n2 1\n255\n", [1]), LIMITS);
    assert.deepEqual([...lacking.rgb8], [1, 0, 0, 0, 0, 0]);
    assert.deepEqual(paths(lacking), ["raster"]);
    const surplus: AutoMovieIngestPpmImage.IRgb8Image = decodePpmImage(image("P6\n2 1\n255\n", [1, 2, 3, 4, 5, 6, 7]), LIMITS);
    assert.deepEqual([...surplus.rgb8], [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(paths(surplus), ["byte 17"]);
    // One and a half samples of two bytes.
    const [deep]: AutoMovieIngestPpmImage.IImage[] = AutoMovieIngestPpmImage.decodeAll(image("P6\n1 1\n65535\n", [1, 0, 9]), LIMITS);
    assert.deepEqual(deep!.samples, Uint16Array.of(256, 0, 0));
    assert.deepEqual(paths(deep!), ["raster"]);
  });

  test("scales another maximum to bytes and says so", (): void => {
    // 2595, 8192 and 32767 of 65535 are 10.1, 31.9 and 127.5 of 255.
    const scaled: AutoMovieIngestPpmImage.IRgb8Image = decodePpmImage(image("P6\n1 1\n65535\n"), LIMITS);
    assert.deepEqual([...scaled.rgb8], [10, 32, 127]);
    assert.deepEqual(paths(scaled), ["maxval"]);
  });

  test("keeps samples of two bytes and any maximum as stored", (): void => {
    const [depth]: AutoMovieIngestPpmImage.IImage[] = AutoMovieIngestPpmImage.decodeAll(
      image("P6\n1 1\n1023\n", [0, 7, 1, 0, 3, 255]),
      LIMITS,
    );
    assert.equal(depth!.maximum, 1023);
    assert.deepEqual(depth!.samples, Uint16Array.of(7, 256, 1023));
    assert.deepEqual(paths(depth!), []);
    const [over]: AutoMovieIngestPpmImage.IImage[] = AutoMovieIngestPpmImage.decodeAll(image("P6\n1 1\n100\n", [0, 101, 0]), LIMITS);
    assert.deepEqual(over!.samples, Uint8Array.of(0, 100, 0));
    assert.match(over!.findings![0]!.reason, /above the maxval 100 .*sample 1 of pixel 0, 0 is 101/u);
  });

  test("reads the images of one file in order within one pixel budget", (): void => {
    const second: number[] = [...image("P6 1 1 255\n", [4, 5, 6])];
    const pair: Uint8Array = image("P6 1 1 255\n", [1, 2, 3, ...second]);
    assert.deepEqual(
      AutoMovieIngestPpmImage.decodeAll(pair, LIMITS).map(({ samples }): number[] => [...samples]),
      [[1, 2, 3], [4, 5, 6]],
    );
    assert.throws((): unknown => AutoMovieIngestPpmImage.decodeAll(pair, { ...LIMITS, maxPixels: 1 }), /exceed maxPixels/u);
  });

  test("keeps the images before bytes that begin no other", (): void => {
    for (const [rest, at] of [[[10], 14], [[80, 54, 32, 49], 18]] as const) {
      const images: AutoMovieIngestPpmImage.IImage[] = AutoMovieIngestPpmImage.decodeAll(
        image("P6 1 1 255\n", [1, 2, 3, ...rest]), { ...LIMITS, maxPixels: 1 },
      );
      assert.deepEqual(images.map(({ samples }): number[] => [...samples]), [[1, 2, 3]]);
      assert.deepEqual(paths(images[0]!), [`byte ${at}`]);
    }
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
      assert.throws((): unknown => decodePpmImage(bytes, options), reason);
    assert.throws((): unknown => decodePpmImage(image("P6\n3 1\n255\n"), LIMITS), /exceed maxPixels/u);
  });
});
