import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCoreMath } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { spreadSupportLoad } from "./spreadSupportLoad";

const at = (x: number, z: number): IAutoMovieVector3 => ({ x, y: 0, z });

/** Signed metres a place lies outside the region the points span. */
function outside(
  points: readonly IAutoMovieVector3[],
  place: IAutoMovieVector3,
): number {
  return AutoMovieCoreMath.preparePointHullDistance(
    AutoMovieCoreMath.prepareConvexHull2D()(points),
  )(place);
}

describe("spreadSupportLoad", () => {
  const left: readonly IAutoMovieVector3[] = [at(0.1, -0.1), at(0.1, 0.1)];
  const right: readonly IAutoMovieVector3[] = [at(-0.1, -0.1), at(-0.1, 0.1)];

  test("leaves unloaded supports their whole polygon", () => {
    assert.deepEqual(spreadSupportLoad([...left, ...right], []), [
      ...left,
      ...right,
    ]);
  });

  test("holds the centre at the shares of two feet", () => {
    const region = spreadSupportLoad(right, [{ share: 0.8, points: left }])!;
    // 0.8 · 0.1 − 0.2 · 0.1 across, and the soles' own length along.
    for (const z of [-0.1, 0, 0.1])
      assert.ok(outside(region, at(0.06, z)) <= 1e-9);
    for (const x of [0.05, 0.07]) assert.ok(outside(region, at(x, 0)) > 0.009);
    assert.ok(outside(region, at(0.06, 0.11)) > 0.009);
  });

  test("refuses shares that leave weight on nothing or exceed it", () => {
    assert.equal(
      spreadSupportLoad([], [{ share: 0.4, points: left }]),
      undefined,
    );
    assert.equal(
      spreadSupportLoad(right, [
        { share: 0.7, points: left },
        { share: 0.5, points: left },
      ]),
      undefined,
    );
    assert.equal(
      spreadSupportLoad(
        [],
        [
          { share: 0.4, points: left },
          { share: 0.6, points: right },
        ],
      )?.length,
      4,
    );
  });
});
