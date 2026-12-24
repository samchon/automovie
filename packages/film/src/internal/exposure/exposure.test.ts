import type { IAutoMovieCompilerFilm, IAutoMoviePictureExposure, IAutoMovieRasterImage } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { judgeExposure } from "./judgeExposure";
import { measurePictureExposure } from "./measurePictureExposure";

type Pixel = readonly [number, number, number];

function image(...pixels: readonly Pixel[]): IAutoMovieRasterImage {
  return { width: pixels.length, height: 1, pixels: Uint8ClampedArray.from(pixels.flatMap((pixel) => [...pixel, 255])) };
}

const NONE: Pixel = [0, 0, 0];
const CROWD: Pixel = [0, 0, 1];
const FIRST: Pixel = [0, 1, 0];
const SECOND: Pixel = [1, 0, 0];
const mask: IAutoMoviePictureExposure.IProps["mask"] = {
  entries: ([["crowd", CROWD, null], ["crowd#0", FIRST, "crowd"], ["crowd#1", SECOND, "crowd"]] as const)
    .map(([id, color, owner]) => ({
      id, owner, kind: "crowd", label: null, nodes: [], slot: null,
      color: `#${color.map((byte) => byte.toString(16).padStart(2, "0")).join("")}`,
    })),
};

test("measures light, not bytes, and counts a member for all that owns it", (): void => {
  const measured = measurePictureExposure({
    mask,
    // The last pixel has a colour that the mask does not give.
    colors: image(NONE, FIRST, FIRST, SECOND, SECOND, [7, 7, 7]),
    picture: image([255, 255, 255], [0, 0, 0], [255, 255, 255], [128, 128, 128], [255, 0, 0], [255, 255, 255]),
  });
  assert.deepEqual(measured.map(({ subject, pixels, clipped, crushed }) => [subject, pixels, clipped, crushed]), [
    ["crowd", 4, 0.5, 0.25], ["crowd#0", 2, 0.5, 0.5], ["crowd#1", 2, 0.5, 0],
  ]);
  // Half of the encoded range is 21.586 % of the light.
  const second: number = (0.2158605 + 0.2126) / 2;
  const [crowd, first, last] = measured.map(({ luminance }) => luminance);
  assert.ok(Math.abs(first! - 0.5) < 1e-12);
  assert.ok(Math.abs(last! - second) < 1e-6);
  assert.ok(Math.abs(crowd! - (0.5 + second) / 2) < 1e-6);
});

test("refuses a mask pass of another size", (): void => {
  assert.throws(() => measurePictureExposure({ mask, colors: image(NONE), picture: image(NONE, NONE) }), RangeError);
});

test("decides only with a limit and a picture of the second", (): void => {
  const figures: IAutoMoviePictureExposure = { subject: "node:hero", pixels: 10, luminance: 0.2, clipped: 0.05, crushed: 0 };
  function judge(limits: IAutoMoviePictureExposure.ILimits, second: number = 1, target: string = "node:hero"):
    IAutoMovieCompilerFilm.ISample["result"] {
    return judgeExposure({ target, exposure: { limits, frames: [{ second: 1, subjects: [figures] }] } }, second).result;
  }
  assert.equal(judge({ luminance: [0.1, 0.2], clipped: 0.05, crushed: 0 }), "passed");
  assert.equal(judge({ luminance: [0.21, 1] }), "violated");
  assert.equal(judge({ clipped: 0.04 }), "violated");
  assert.equal(judge({}), "undecided");
  assert.equal(judge({ clipped: 1 }, 1 + 1 / 24), "undecided");
  assert.equal(judge({ clipped: 1 }, 1, "node:other"), "undecided");
  assert.deepEqual(judgeExposure({ target: "node:hero" }, 1), { result: "undecided" });
});
