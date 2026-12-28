import type { IAutoMoviePictureExposure, IAutoMovieRasterImage } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmExposure } from "../index";

type Pixel = readonly [number, number, number];

function raster(width: number, height: number, pixels: readonly Pixel[]): IAutoMovieRasterImage {
  return {
    width,
    height,
    pixels: Uint8ClampedArray.from(pixels.flatMap((pixel) => [...pixel, 255])),
  };
}

describe("AutoMovieFilmExposure.measure", (): void => {
  test("measures exposure across unrelated picture sizes, tones and empty images", (): void => {
    const mask: IAutoMoviePictureExposure.IProps["mask"] = {
      entries: [
        { id: "group", owner: null, kind: "set", label: null, nodes: [], slot: null, color: "#000001" },
        { id: "a", owner: "group", kind: "prop", label: null, nodes: [], slot: null, color: "#000100" },
        { id: "b", owner: "group", kind: "prop", label: null, nodes: [], slot: null, color: "#010000" },
      ],
    };

    const measured = AutoMovieFilmExposure.measure({
      mask,
      colors: raster(2, 2, [[0, 1, 0], [0, 1, 0], [1, 0, 0], [0, 0, 0]]),
      picture: raster(2, 2, [[0, 0, 0], [255, 255, 255], [255, 0, 0], [128, 128, 128]]),
    });
    assert.deepEqual(
      measured.map(({ subject, pixels, clipped, crushed }) => [subject, pixels, clipped, crushed]),
      [
        ["a", 2, 0.5, 0.5],
        ["b", 1, 1, 0],
        ["group", 3, 2 / 3, 1 / 3],
      ],
    );
    const byId = new Map(measured.map((entry) => [entry.subject, entry]));
    assert.ok(Math.abs(byId.get("a")!.luminance - 0.5) < 1e-12);
    assert.ok(Math.abs(byId.get("b")!.luminance - 0.2126) < 1e-12);

    // Empty picture has nothing to measure.
    const empty = AutoMovieFilmExposure.measure({
      mask,
      colors: raster(0, 0, []),
      picture: raster(0, 0, []),
    });
    assert.deepEqual(empty, []);

    // Mismatched mask and picture dimensions throw RangeError.
    assert.throws(
      (): unknown =>
        AutoMovieFilmExposure.measure({
          mask,
          colors: raster(1, 1, [[0, 0, 0]]),
          picture: raster(2, 1, [[0, 0, 0], [0, 0, 0]]),
        }),
      RangeError,
    );
  });
});
