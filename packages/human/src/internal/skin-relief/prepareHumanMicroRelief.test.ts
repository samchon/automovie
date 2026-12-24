import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import type { IHumanMicroRelief } from "./IHumanMicroRelief";
import { prepareHumanMicroRelief } from "./prepareHumanMicroRelief";

type IRelief = IHumanMicroRelief["height"];

/** Heights along a 4 mm line of a surface that faces forward. */
function line(relief: IRelief, step: number): number[] {
  const out: number[] = [];
  for (let along: number = 0; along < 0.004; along += step)
    out.push(relief([0.1, 1.5 + along, 0.02], [1, 0, 0]));
  return out;
}

/** Root mean square slope along that line. */
function slope(relief: IRelief): number {
  const heights: number[] = line(relief, 0.00005);
  let sum: number = 0;
  for (let i: number = 1; i < heights.length; ++i)
    sum += ((heights[i]! - heights[i - 1]!) / 0.00005) ** 2;
  return Math.sqrt(sum / (heights.length - 1));
}

let fine: IRelief;
let coarse: IRelief;
let hollow: IRelief;
let blurred: IRelief;

beforeAll((): void => {
  ({ height: fine, cavity: hollow } = prepareHumanMicroRelief(0.00005));
  ({ height: coarse, cavity: blurred } = prepareHumanMicroRelief(0.00016));
});

test("the grain stays within tens of microns and repeats after 51.2 mm", (): void => {
  const heights: number[] = line(fine, 0.00005);
  assert.ok(heights.every((value: number): boolean => Math.abs(value) < 0.00008));
  assert.ok(Math.max(...heights) - Math.min(...heights) > 0.000005);
  for (const normal of [[1, 0, 0], [0, 1, 0], [0, 0, 1]])
    assert.ok(nclose(
      fine([0.1, 1.5, 0.02], normal), fine([0.1512, 1.5512, 0.0712], normal), 1e-10,
    ));
});

test("a coarser image takes a gentler slope", (): void => {
  // The source's tile holds a mean square slope of about 0.0087 in two axes.
  assert.ok(slope(fine) > 0.02 && slope(fine) < 0.2, String(slope(fine)));
  assert.ok(slope(coarse) < slope(fine) && slope(coarse) > 0.005, String(slope(coarse)));
});

test("hollows lie where the skin is low and take nothing on the mean", (): void => {
  let sum: number = 0;
  let low: number = 0;
  let count: number = 0;
  let deepest: number = 0;
  let spread: number = 0;
  let soft: number = 0;
  // Every fourth pixel of the whole tile, off the pixels' own phase.
  for (let up: number = 0; up < 1024; up += 4)
    for (let across: number = 0; across < 1024; across += 4) {
      const point: number[] = [0.1, 0.00005 * up, 0.00005 * across];
      const value: number = hollow(point, [1, 0, 0]);
      sum += value;
      deepest = Math.max(deepest, value);
      spread += value * value;
      const mean: number = blurred(point, [1, 0, 0]);
      soft += mean * mean;
      if (value < 0.3) continue;
      low += fine(point, [1, 0, 0]);
      ++count;
    }
  // The source's mean over all its pixels, whose spread of 0.13 leaves 0.0005 to these 65,536.
  assert.ok(Math.abs(sum / 65536) < 0.0025, String(sum / 65536));
  assert.ok(deepest > 0.8 && deepest <= 1 - 0.12783, String(deepest));
  // A coarser image holds less of it, and still the wide pits.
  assert.ok(soft < 0.95 * spread && soft > 0.3 * spread, String(soft / spread));
  assert.ok(count > 500 && low / count < -0.00001, `${count} ${low / count}`);
});

test("turning the surface blends the projections without a jump", (): void => {
  let last: number | undefined;
  for (let angle: number = 0; angle <= Math.PI / 2; angle += Math.PI / 720) {
    const height: number = fine([0.1, 1.5, 0.02], [Math.cos(angle), 0, Math.sin(angle)]);
    if (last !== undefined) assert.ok(Math.abs(height - last) < 0.000002);
    last = height;
  }
});
