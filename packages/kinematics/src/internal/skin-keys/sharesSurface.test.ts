import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sharesSurface } from "./sharesSurface";

describe("sharesSurface", (): void => {
  const prepared = {} as NonNullable<AutoMovieGeometrySkinKeys.ISkin["prepared"]>;
  /** The skin reads the middle one of three links and the last one of three values. */
  const skin = { prepared, depends: { links: [1], coordinates: [2] } };
  /** Count up both lists, with one entry of them replaced. */
  const poseOf = (list?: "values" | "frames", at: number = 0, value: number = 0) => {
    const posed = { values: Float64Array.of(0, 1, 2), frames: Float64Array.from({ length: 21 }, (_, one) => one) };
    if (list !== undefined) posed[list][at] = value;
    return posed;
  };

  test("holds while all that the skin reads keeps its bits, whatever else moves", (): void => {
    assert.equal(sharesSurface(skin, poseOf(), poseOf()), true);
    for (const at of [0, 1]) assert.equal(sharesSurface(skin, poseOf(), poseOf("values", at, 9)), true, `value ${at}`);
    for (const at of [0, 6, 14, 20]) assert.equal(sharesSurface(skin, poseOf(), poseOf("frames", at, 99)), true, `frame ${at}`);
  });

  test("ends with the least change of one number that the skin reads", (): void => {
    assert.equal(sharesSurface(skin, poseOf(), poseOf("values", 2, 2 + 2 * Number.EPSILON)), false);
    for (let at: number = 7; at < 14; ++at)
      assert.equal(sharesSurface(skin, poseOf(), poseOf("frames", at, at * (1 + Number.EPSILON))), false, `frame ${at}`);
    // The signs of zero are other bits.
    assert.equal(sharesSurface(skin, poseOf("frames", 7, 0), poseOf("frames", 7, -0)), false);
  });

  test("needs a skin that states what it reads, or the very same pose", (): void => {
    const [posed, equal] = [poseOf(), poseOf()];
    assert.equal(sharesSurface({ prepared, depends: undefined }, posed, equal), false);
    assert.equal(sharesSurface({ prepared, depends: undefined }, posed, posed), true);
    assert.equal(sharesSurface({ prepared: undefined, depends: undefined }, posed, posed), false);
    const dressed = { prepared: undefined, depends: skin.depends };
    assert.equal(sharesSurface(dressed, posed, posed), true);
    assert.equal(sharesSurface(dressed, posed, equal), true);
    assert.equal(sharesSurface(dressed, posed, poseOf("frames", 7, -7)), false);
  });
});
