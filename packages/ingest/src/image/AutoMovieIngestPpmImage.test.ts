import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieIngestPpmImage } from "../index";

describe("AutoMovieIngestPpmImage.decode", (): void => {
  test("reads commented P6 headers and returns detached RGB pixels", (): void => {
    const bytes: Uint8Array = image("P6\n# RGB8 fixture\n2\t1\n255\n");
    const result: ReturnType<typeof AutoMovieIngestPpmImage.decode> =
      AutoMovieIngestPpmImage.decode(bytes, LIMITS);
    assert.deepEqual([result.width, result.height], [2, 1]);
    assert.deepEqual(Array.from(result.rgb8), [10, 35, 32, 0, 127, 255]);
    assert.equal(result.transfer, "srgb");

    bytes[bytes.length - 1] = 1;
    assert.equal(result.rgb8[5], 255);
  });

  test("refuses unsupported headers and incomplete or trailing raster bytes", (): void => {
    const malformed: readonly [bytes: Uint8Array, reason: RegExp][] = [
      [image("P3\n2 1\n255\n"), /raw P6/],
      [image("P6\n2 1\n65535\n"), /maxval 255/],
      [image("P6\n2x 1\n255\n"), /decimal integer tokens/],
      [image("P6\n0 1\n255\n"), /dimensions/],
      [image("P6\n2 1\n255#comment\n"), /whitespace delimiter/],
      [new Uint8Array([80, 54, 10, 35]), /header is truncated/],
      [image("P6\n2 1\n255\n", [1]), /complete RGB8 raster/],
      [image("P6\n2 1\n255\n", [1, 2, 3, 4, 5, 6, 7]), /trailing bytes/],
    ];
    for (const [bytes, reason] of malformed)
      assert.throws(() => AutoMovieIngestPpmImage.decode(bytes, LIMITS), reason);
  });

  test("enforces header and pixel budgets", (): void => {
    const bytes: Uint8Array = image("P6\n2 1\n255\n");
    const budgets: readonly [options: IAutoMoviePpmImageDecodeOptions, reason: RegExp][] = [
      [{ ...LIMITS, maxPixels: 1 }, /exceed maxPixels/],
      [{ ...LIMITS, maxHeaderBytes: 5 }, /exceeds maxHeaderBytes/],
      [{ ...LIMITS, maxPixels: 0 }, /positive pixel and header budgets/],
    ];
    for (const [options, reason] of budgets)
      assert.throws(() => AutoMovieIngestPpmImage.decode(bytes, options), reason);
    assert.throws(
      () => AutoMovieIngestPpmImage.decode(image("P6\n3 1\n255\n"), LIMITS),
      /exceed maxPixels/,
    );
  });
});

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
