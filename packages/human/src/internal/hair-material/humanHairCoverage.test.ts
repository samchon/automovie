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

test("a mixture keeps the white cutout and gives both colours equal area in every third", (): void => {
  const white: IAutoMovieEncodePng.IProps = humanHairCoverage();
  const { width, height, pixels }: IAutoMovieEncodePng.IProps = humanHairCoverage(["#beb7aa", "#4b4644"]);
  const areas: [number, number] = [0, 0];
  for (let i: number = 0; i < pixels.length; i += 4) {
    const light: boolean = pixels[i] === 0xbe;
    assert.deepEqual(Array.from(pixels.subarray(i, i + 3)), light ? [0xbe, 0xb7, 0xaa] : [0x4b, 0x46, 0x44]);
    assert.equal(pixels[i + 3], white.pixels[i + 3]);
    areas[light ? 0 : 1] += pixels[i + 3]! / 255;
    // A colour changes only between two transparent gap texels, so linear
    // filtering inside a stroke never blends the two.
    if ((i / 4) % width > 0 && pixels[i] !== pixels[i - 4])
      assert.equal(pixels[i + 3]! + pixels[i - 1]!, 0);
  }
  // Six strokes of tip rank sum 33 each cover half of 77/192 of the chart,
  // with the rounding and last rows of the whole atlas's bound above.
  for (const area of areas)
    assert.ok(Math.abs(area - width * height * 77 / 384) <= 6 * (height / 255 + 1));
  for (let third: number = 0; third < 3; ++third) {
    const seen: Set<number> = new Set();
    for (let x: number = third * width / 3; x < (third + 1) * width / 3; ++x) seen.add(pixels[4 * x]!);
    assert.equal(seen.size, 2);
  }
});
