import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { foldHumanLips } from "./foldHumanLips";
import { shadeHumanGlobe } from "./shadeHumanGlobe";
import { weighHumanLidMargins } from "./weighHumanLidMargins";

const CENTRE: AutoMovieVector3Tuple = [0.08, 1.6, 0.031];

/** A lid over the eye from 13 mm on one side of its middle to 13 mm on the other. */
function lid(height: number): AutoMovieVector3Tuple[] {
  return Array.from({ length: 27 }, (_: unknown, i: number): AutoMovieVector3Tuple => {
    const z: number = (i - 13) / 1000;
    return [0.09, CENTRE[1] + height * (1 - (z / 0.013) ** 2), CENTRE[2] + z];
  });
}

test("lids darken an eyeball under them and most of all in its corners", (): void => {
  const at = (up: number, right: number): number[] => {
    const [r, g, b]: Float32Array = shadeHumanGlobe([0.01, up / 1000, right / 1000], CENTRE, [lid(-0.005), lid(0.006)]);
    return [r!, g!, b!];
  };
  const middle: number[] = at(0, 0);
  const under: number[] = at(5, 0);
  const low: number[] = at(-4.6, 0);
  for (let c: number = 0; c < 3; ++c) {
    assert.ok(middle[c]! > 0.9 && middle[c]! <= 1);
    // The upper lid shades more than the lower one.
    assert.ok(under[c]! < low[c]! && low[c]! < middle[c]!);
  }
  // The inner corner of a right eye lies toward the middle of the face.
  const corner: number[] = at(0, -12.5);
  assert.ok(corner[0]! < 0.6 * middle[0]!);
  assert.ok(corner[0]! / corner[1]! > 1.3 && corner[1]! > corner[2]!);
});

test("the edge of a lid is wet and the skin before it dry", (): void => {
  const edge: AutoMovieVector3Tuple[] = lid(0.006);
  const [x, y, z]: AutoMovieVector3Tuple = edge[13]!;
  const weights: Float32Array = weighHumanLidMargins([x, y, z, x + 0.0014, y, z, x + 0.003, y, z, 0, 0, 0], edge);
  assert.equal(weights[0], 1);
  assert.ok(weights[1]! > 0 && weights[1]! < 1);
  assert.deepEqual([...weights.subarray(2)], [0, 0]);
  assert.deepEqual([...weighHumanLidMargins([x, y, z], [])], [0]);
});

test("the fold between the lips is deepest at the rim and gone before the border", (): void => {
  // The rim, two places on a lip of 8 mm, its border, and skin that is no lip.
  const heights: readonly number[] = [0, 0.0012, 0.0024, 0.008, 0.001];
  const positions: number[] = heights.flatMap((y: number): number[] => [0, y, 0]);
  const coordinates: number[] = [0, 0, 0, 0, 1].flatMap((owner: number): number[] => [owner, 0, 0]);
  const share: Float32Array = foldHumanLips(
    coordinates, positions, [0], new Float32Array(5), Uint8Array.of(1, 0), [0.008, 0.01],
  );
  assert.equal(share[0], 1);
  assert.ok(share[1]! < 1 && share[2]! < share[1]! && share[2]! > 0);
  assert.deepEqual([...share.subarray(3)], [0, 0]);
});
