import type { IAutoMovieEncodePng } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_HAIR_STROKES } from "./HUMAN_HAIR_STROKES";
import { humanHairCoverage } from "./humanHairCoverage";

test("the white cutout samples the direct triangles in root-first order", (): void => {
  const image: IAutoMovieEncodePng.IProps = humanHairCoverage();
  const { width, height, pixels }: IAutoMovieEncodePng.IProps = image;
  assert.equal(pixels.length, width * height * 4);
  assert.deepEqual(humanHairCoverage().pixels, pixels);
  let area: number = 0;
  let visible: number = 0;
  let mismatch: number = 0;
  let firstMoment: number = 0;
  for (let y: number = 0; y < height; ++y) {
    const v: number = (y + 0.5) / height;
    for (let x: number = 0; x < width; ++x) {
      const u: number = (x + 0.5) / width;
      const index: number = 4 * (y * width + x);
      if (pixels[index] !== 255 || pixels[index + 1] !== 255 || pixels[index + 2] !== 255)
        assert.fail("The mask changes the colour of a bilinear sample.");
      const alpha: number = pixels[index + 3]! / 255;
      // Each cropped third is sampled independently. Linear filtering
      // at either boundary must see two fully transparent texels.
      const column: number = x % (width / 3);
      if (column === 0 || column === width / 3 - 1) assert.equal(alpha, 0);
      area += alpha;
      firstMoment += v * alpha;
      if (alpha >= 0.5) ++visible;
      // Direct triangle point test by the sum of normalized horizontal
      // distance from the centre line and vertical distance from the base.
      let inside: boolean = false;
      for (const stroke of HUMAN_HAIR_STROKES)
        if (Math.abs(2 * u - stroke.left - stroke.right) / (stroke.right - stroke.left)
          + v / stroke.tip <= 1) inside = true;
      if (inside !== (alpha >= 0.5)) ++mismatch;
    }
  }
  // Each pair of sloping edges intersects at most two quantized cells per
  // row. The triangular tip's last row adds at most one pixel per stroke.
  const count: number = HUMAN_HAIR_STROKES.length;
  assert.ok(Math.abs(area - width * height * 77 / 192) <= count * (height / 255 + 1));
  // A one-texel alias band on each boundary contains at most one half-cell
  // of binary area error per edge per row.
  assert.ok(Math.abs(visible - area) <= count * height);
  // At a texel centre the half-coverage cutoff agrees exactly with
  // triangle inclusion. A tie on a sloping edge would require
  // 121 (2y + 1) = 64 (44 - rank) (21 - 2k) for integer row y and
  // distance k + 1/2 to the centre line. The two sides differ in parity.
  assert.equal(mismatch, 0);
  // Triangle centroids sit one third of the way from the root to the tip.
  assert.ok(firstMoment / area >= 0.25 && firstMoment / area < 1 / 3);
});
