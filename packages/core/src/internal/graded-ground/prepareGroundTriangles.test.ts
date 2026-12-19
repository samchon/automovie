import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieHeightRule } from "@automovie/interface";

import { prepareGroundTriangles } from "./prepareGroundTriangles";

function rule(x: number = 0): IAutoMovieHeightRule.IGraded {
  return {
    kind: "graded",
    extent: { x, z: 0, width: 20, depth: 20 },
    relief: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
    beds: [],
    tolerance: 0.05,
  };
}

describe("prepareGroundTriangles", (): void => {
  test("prepares a rule object again after its content changes", (): void => {
    const changed: IAutoMovieHeightRule.IGraded = rule();
    const first = prepareGroundTriangles(changed);
    assert.equal(first.ground.extent.x, 0);
    changed.extent = { x: 5, z: 0, width: 20, depth: 20 };
    const second = prepareGroundTriangles(changed);
    assert.equal(second.ground.extent.x, 5);
  });

  test("does not share a drawing between negative zero and zero", (): void => {
    const negativeZero: number = Number.parseFloat("-0");
    const negative = prepareGroundTriangles(rule(negativeZero));
    assert.ok(Object.is(negative.ground.extent.x, -0));
    const positive = prepareGroundTriangles(rule(0));
    assert.ok(Object.is(positive.ground.extent.x, 0));
  });

  test("shares one drawing between equal copies", (): void => {
    const original: IAutoMovieHeightRule.IGraded = {
      ...rule(2),
      tolerance: 0.125,
    };
    const copy: IAutoMovieHeightRule.IGraded = JSON.parse(
      JSON.stringify(original),
    ) as IAutoMovieHeightRule.IGraded;
    assert.equal(prepareGroundTriangles(copy), prepareGroundTriangles(original));
  });
});
