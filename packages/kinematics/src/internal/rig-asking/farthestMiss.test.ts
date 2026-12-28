import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { farthestMiss } from "./farthestMiss";
import { layFlatSide } from "./layFlatSide";
import { layRoundSide } from "./layRoundSide";

function at(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

describe("The farthest point of a cell from the nearest of some bodies", (): void => {
  test("between two balls it lies where both are equally far, and is never read too small", (): void => {
    const { parts } = layRoundSide([at(-1, 0, 0)], false, true, 0.25);
    const both = [...parts, ...layRoundSide([at(1, 0, 0)], false, true, 0.25).parts];
    // At the middle of the segment the way to either ball is `1 - 0.25`.
    for (const fine of [0.1, 0.001, 0.00001]) {
      const read: number = farthestMiss([[at(-1, 0, 0), at(1, 0, 0)]], both, 0, fine);
      assert.ok(read >= 0.75 && read <= 0.75 + fine, `${read}`);
    }
    // A greater distance that is known already takes the question away.
    assert.equal(farthestMiss([[at(-1, 0, 0), at(1, 0, 0)]], both, 2, 0.001), 2);
  });

  test("a face of several parts is one where a pad crosses their seams", (): void => {
    const { parts } = layFlatSide(at(0, 0, 0), at(1, 0, 0), at(0, 0, 1), [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]]);
    const read: number = farthestMiss([[at(0.1, 0, 0.1), at(0.9, 0, 0.1), at(0.1, 0, 0.9)]], parts, 0, 0.01);
    assert.ok(read >= 0 && read <= 0.01, `${read}`);
    // The outer corner of the square around the face is one metre from both walls of the notch.
    const beyond: number = farthestMiss([[at(0, 0, 0), at(2, 0, 0), at(2, 0, 2)], [at(0, 0, 0), at(2, 0, 2), at(0, 0, 2)]], parts, 0, 0.01);
    assert.ok(beyond >= 1 - 1e-12 && beyond <= 1.01, `${beyond}`);
  });

  test("the segment across a notch misses by 40 cm in either order", (): void => {
    const { parts } = layFlatSide(at(0, 0, 0), at(1, 0, 0), at(0, 0, 1), [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]]);
    const edge = [at(1.9, 0, 0.9), at(0.9, 0, 1.9)];
    for (const line of [edge, [...edge].reverse()]) {
      const read = farthestMiss([line], parts, 0, 1e-6);
      assert.ok(read >= 0.4 - 1e-12 && read <= 0.4 + 1e-6);
    }
  });

  test("at adjacent coordinates the bound survives a midpoint rounded back to an end", (): void => {
    const edge = [at(1, 0, 0), at(1 + Number.EPSILON, 0, 0)];
    assert.equal(farthestMiss([edge], edge.map((end) =>
      (point) => Math.abs(point.x - end.x)), 0, 0), Number.EPSILON);
  });

  test("a round body is touched where a segment stands off its axis by the radius", (): void => {
    const { parts, sunk } = layRoundSide([at(0, 0, 0), at(0, 2, 0)], false, false, 0.5);
    assert.ok(sunk);
    const beside = [at(0.5, 0.5, 0), at(0.5, 1.5, 0)];
    assert.equal(farthestMiss([beside], parts, 0, 0.001), 0);
    assert.equal(sunk(beside), 0);
    // Across the axis it is as deep as the radius, and past an end it is off the side.
    assert.equal(sunk([at(-1, 1, 0), at(1, 1, 0)]), 0.5);
    assert.equal(farthestMiss([[at(0.5, 1.5, 0), at(0.5, 2.25, 0)]], parts, 0, 0.001), 0.25);
  });
});

test.each([0.01, 0.00001])("a proven cover breach stops subdivision at tolerance %g", (tolerance) => {
  // The two distances cross at 2/3. Neither endpoint is the farthest.
  let calls = 0;
  const cells = [[at(0, 0, 0), at(1, 0, 0)]];
  const parts = [
    ({ x }: IAutoMovieVector3) => { ++calls; return x; },
    ({ x }: IAutoMovieVector3) => { ++calls; return 2 * (1 - x); },
  ];
  const fine = tolerance / 64;
  const bound = farthestMiss(cells, parts, 0, fine, tolerance);
  assert.ok(bound >= 2 / 3 && bound <= 1, String(bound));
  assert.equal(calls, 6);
  const measured = farthestMiss(cells, parts, 0, fine);
  assert.ok(measured >= 2 / 3 && measured <= 2 / 3 + fine);
});
