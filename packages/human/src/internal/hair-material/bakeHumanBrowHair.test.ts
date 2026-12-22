import type { IAutoMovieEncodePng } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_HAIR_SWATCHES } from "./HUMAN_HAIR_SWATCHES";
import { bakeHumanBrowHair } from "./bakeHumanBrowHair";
import { coverHumanBrowHairs } from "./coverHumanBrowHairs";

/** Strips of one brow in charbaby 047e164d. */
const LAYERS: number = 6;

/** Share of pixels at least half opaque, over a horizontal range of the image. */
function coverage(image: IAutoMovieEncodePng.IProps, from: number = 0, to: number = image.width): number {
  let covered: number = 0;
  for (let y: number = 0; y < image.height; ++y)
    for (let x: number = from; x < to; ++x)
      if (image.pixels[4 * (y * image.width + x) + 3]! >= 128) ++covered;
  return covered / ((to - from) * image.height);
}

test("hairs taper from the root, blend by coverage and leave other pixels alone", (): void => {
  const width: number = 64;
  const canvas: Float64Array = new Float64Array(4 * width * 16).fill(0.25);
  // One hair of two pixels lies along row 8, and another crosses it at x = 32.
  coverHumanBrowHairs(canvas, width, [
    { points: [[4, 8], [60, 8]], width: 2, color: [1, 0, 0], opacity: 0.5 },
    { points: [[32, 2], [32, 14]], width: 2, color: [0, 1, 0], opacity: 0.8 },
  ]);
  function pixel(x: number, y: number): number[] {
    return Array.from(canvas.subarray(4 * (y * width + x), 4 * (y * width + x) + 4));
  }
  // Past the fade in and before the tip, a hair is as opaque as authored.
  assert.deepEqual(pixel(20, 8), [1, 0, 0, 0.5]);
  // Two layers pass (1 - 0.5)(1 - 0.8) of the light, and weigh 0.5 to 0.8.
  const [red, green, blue, alpha]: number[] = pixel(32, 8);
  assert.ok(Math.abs(alpha! - 0.9) < 1e-12);
  assert.ok(Math.abs(red! - 0.5 / 1.3) < 1e-12 && Math.abs(green! - 0.8 / 1.3) < 1e-12 && blue === 0);
  assert.ok(pixel(58, 8)[3]! < pixel(20, 8)[3]!);
  assert.deepEqual(pixel(20, 12), [0.25, 0.25, 0.25, 0.25]);
});

test("a brow image holds its strips apart over its own pigment", (): void => {
  const image: IAutoMovieEncodePng.IProps = bakeHumanBrowHair("left", "red", 0.85);
  assert.deepEqual([image.width, image.height, image.channels], [1024, 256, 4]);
  assert.equal(image.pixels.length, 4 * 1024 * 256);
  const filled: boolean[] = Array.from({ length: image.height }, (_: unknown, y: number): boolean =>
    image.pixels.subarray(4 * 1024 * y, 4 * 1024 * (y + 1)).some((value: number, i: number): boolean =>
      i % 4 === 3 && value > 0));
  // Clear rows part the strips, so filtering one never reads the next.
  const runs: number = filled.filter((on: boolean, y: number): boolean => on && filled[y - 1] !== true).length;
  assert.equal(runs, LAYERS);
  // An unpainted pixel still holds the swatch, so a cut edge takes no black.
  const swatch: string = HUMAN_HAIR_SWATCHES.red;
  const clear: number = 4 * 1024 * filled.indexOf(false);
  for (let c: number = 0; c < 3; ++c) {
    const expected: number = Math.min(0.85 * 255, Math.max(0.075 * 255, parseInt(swatch.slice(2 * c + 1, 2 * c + 3), 16)));
    assert.ok(Math.abs(image.pixels[clear + c]! - expected) <= 1);
  }
  assert.deepEqual(bakeHumanBrowHair("left", "red", 0.85).pixels, image.pixels);
  assert.notDeepEqual(bakeHumanBrowHair("right", "red", 0.85).pixels, image.pixels);
});

test("a brow starts thinner at its head than it runs over its body", (): void => {
  for (const side of ["left", "right"] as const) {
    const image: IAutoMovieEncodePng.IProps = bakeHumanBrowHair(side, "black", 0.85);
    const tenth: number = Math.floor(image.width / 10);
    const body: number = coverage(image, 4 * tenth, 5 * tenth);
    const head: number = coverage(image, 0, tenth);
    assert.ok(head > 0 && head < 0.7 * body, `${side}: ${head} of ${body}`);
  }
});

test("density grows the same brow fuller, and only gray hair depends on the person", (): void => {
  const shares: number[] = [0.01, 0.5, 1].map((density: number): number =>
    coverage(bakeHumanBrowHair("left", "black", density)));
  assert.ok(0 < shares[0]! && shares[0]! < shares[1]! && shares[1]! < shares[2]!, `${shares}`);
  assert.deepEqual(
    bakeHumanBrowHair("left", "black", 0.5, 1).pixels, bakeHumanBrowHair("left", "black", 0.5, 2).pixels,
  );
  const gray: IAutoMovieEncodePng.IProps = bakeHumanBrowHair("left", "gray", 0.5, 1);
  assert.notDeepEqual(bakeHumanBrowHair("left", "gray", 0.5, 2).pixels, gray.pixels);
  // White and pigmented hairs stand side by side.
  const tones: number[] = [];
  for (let i: number = 0; i < gray.pixels.length; i += 4)
    if (gray.pixels[i + 3]! > 200) tones.push(gray.pixels[i + 1]!);
  assert.ok(Math.max(...tones) > 2 * Math.min(...tones));
});
