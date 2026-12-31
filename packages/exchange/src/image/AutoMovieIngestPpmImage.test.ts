import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestPpmImage } from "./AutoMovieIngestPpmImage";

function ppm(header: string, raster: readonly number[]): Uint8Array {
  return Uint8Array.from([...new TextEncoder().encode(header), ...raster]);
}

describe("AutoMovieIngestPpmImage", (): void => {
  const limits: IAutoMoviePpmImageDecodeOptions = {
    maxPixels: 8,
    maxHeaderBytes: 128,
    transfer: "srgb",
  };

  test("decodes unrelated 8-bit and 16-bit P6 images through public decode and decodeAll", (): void => {
    const tinyBytes: Uint8Array = ppm("P6\n# swatch\n2 1\n255\n", [
      12, 34, 56, 200, 150, 100,
    ]);
    const rgb8: AutoMovieIngestPpmImage.IRgb8Image =
      AutoMovieIngestPpmImage.decode(tinyBytes, limits);
    assert.deepEqual([rgb8.width, rgb8.height], [2, 1]);
    assert.deepEqual(Array.from(rgb8.rgb8), [12, 34, 56, 200, 150, 100]);
    assert.equal(rgb8.transfer, "srgb");
    assert.equal(rgb8.findings, undefined);
    // Output buffer is detached from caller bytes.
    tinyBytes[tinyBytes.length - 1] = 0;
    assert.equal(rgb8.rgb8[5], 100);

    const deepFirst: Uint8Array = ppm("P6\n1 1\n1023\n", [1, 255, 2, 0, 3, 255]);
    const deepSecond: Uint8Array = ppm("P6\n1 2\n255\n", [
      10, 20, 30, 40, 50, 60,
    ]);
    const multi: Uint8Array = Uint8Array.from([...deepFirst, ...deepSecond]);
    const all: AutoMovieIngestPpmImage.IImage[] =
      AutoMovieIngestPpmImage.decodeAll(multi, {
        ...limits,
        transfer: "bt709",
      });
    assert.equal(all.length, 2);
    assert.equal(all[0]!.maximum, 1023);
    assert.deepEqual(all[0]!.samples, Uint16Array.of(511, 512, 1023));
    assert.equal(all[0]!.transfer, "bt709");
    assert.equal(all[0]!.findings, undefined);
    assert.deepEqual([all[1]!.width, all[1]!.height], [1, 2]);
    assert.deepEqual(all[1]!.samples, Uint8Array.of(10, 20, 30, 40, 50, 60));
  });

  test("refuses malformed headers and invalid or non-finite budgets", (): void => {
    const valid: Uint8Array = ppm("P6\n2 1\n255\n", [1, 2, 3, 4, 5, 6]);
    for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.throws(
        (): unknown =>
          AutoMovieIngestPpmImage.decode(valid, { ...limits, maxPixels: bad }),
        /positive pixel and header budgets/u,
      );
      assert.throws(
        (): unknown =>
          AutoMovieIngestPpmImage.decodeAll(valid, {
            ...limits,
            maxHeaderBytes: bad,
          }),
        /positive pixel and header budgets/u,
      );
    }
    assert.throws(
      (): unknown =>
        AutoMovieIngestPpmImage.decode(valid, { ...limits, maxPixels: 1 }),
      /exceed maxPixels/u,
    );
    assert.throws(
      (): unknown =>
        AutoMovieIngestPpmImage.decode(valid, { ...limits, maxHeaderBytes: 4 }),
      /exceeds maxHeaderBytes/u,
    );
    assert.throws(
      (): unknown =>
        AutoMovieIngestPpmImage.decode(ppm("P3\n1 1\n255\n", [1, 2, 3]), limits),
      /No raw P6 image/u,
    );
    assert.throws(
      (): unknown =>
        AutoMovieIngestPpmImage.decode(
          ppm("P6\n0 2\n255\n", [1, 2, 3]),
          limits,
        ),
      /0 by 2 pixels/u,
    );
  });

  test("preserves decoded pixels with findings on short rasters, clamped values, scaling and trailing bytes", (): void => {
    const shortAndScaled: AutoMovieIngestPpmImage.IRgb8Image =
      AutoMovieIngestPpmImage.decode(ppm("P6\n2 1\n100\n", [50, 120]), limits);
    // 50/100 -> 128, 120 clamped to 100 -> 255, remaining samples filled with 0.
    assert.deepEqual(Array.from(shortAndScaled.rgb8), [128, 255, 0, 0, 0, 0]);
    assert.deepEqual(
      (shortAndScaled.findings ?? []).map(({ path }): string => path),
      ["raster", "raster", "maxval"],
    );

    const trailing: AutoMovieIngestPpmImage.IImage[] =
      AutoMovieIngestPpmImage.decodeAll(
        ppm("P6\n1 1\n255\n", [9, 8, 7, 65, 66]),
        limits,
      );
    assert.equal(trailing.length, 1);
    assert.deepEqual(trailing[0]!.samples, Uint8Array.of(9, 8, 7));
    assert.deepEqual(
      (trailing[0]!.findings ?? []).map(({ path }): string => path),
      ["byte 14"],
    );
  });
});
