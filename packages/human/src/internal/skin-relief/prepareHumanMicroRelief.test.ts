import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { prepareHumanMicroRelief } from "./prepareHumanMicroRelief";

type IRelief = ReturnType<typeof prepareHumanMicroRelief>;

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

beforeAll((): void => {
  fine = prepareHumanMicroRelief(0.00005);
  coarse = prepareHumanMicroRelief(0.00016);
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

test("turning the surface blends the projections without a jump", (): void => {
  let last: number | undefined;
  for (let angle: number = 0; angle <= Math.PI / 2; angle += Math.PI / 720) {
    const height: number = fine([0.1, 1.5, 0.02], [Math.cos(angle), 0, Math.sin(angle)]);
    if (last !== undefined) assert.ok(Math.abs(height - last) < 0.000002);
    last = height;
  }
});
