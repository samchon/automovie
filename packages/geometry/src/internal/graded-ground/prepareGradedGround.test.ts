import type { IAutoMovieHeightRule } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySpace } from "../../space/AutoMovieGeometrySpace";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { prepareGradedGround } from "./prepareGradedGround";
import { prepareGroundBed } from "./prepareGroundBed";
import { shapedRelief } from "./shapedRelief";

const M: number = powerOfTwo(53);
const CORNERS = [{ x: 0, z: 1 }, { x: 1, z: 1 }, { x: 1, z: 2 }, { x: 0, z: 2 }];

function plane(originHeight: number, slopeX: number, slopeZ: number): IAutoMovieHeightRule.IPlane {
  return { kind: "plane", originHeight, slopeX, slopeZ };
}

function graded(
  relief: IAutoMovieHeightRule.IGraded["relief"],
  beds: IAutoMovieHeightRule.IBed[] = [],
): IAutoMovieHeightRule.IGraded {
  return {
    kind: "graded", relief, beds, tolerance: 0.01,
    extent: { x: -3, z: -2, width: 7, depth: 7 },
  };
}

function checkHeight(rule: IAutoMovieHeightRule, x: number, z: number, expected: number): void {
  const ground = prepareGroundRule(rule);
  const height = AutoMovieGeometrySpace.prepareSurfaceHeightAt({ height: rule });
  assert.equal(height(x, z), expected);
  assert.equal(ground.height(x, z), expected);
  assert.equal(ground.sample(x, z).height, expected);
}

describe("prepareGradedGround", () => {
  test("plain and shaped relief preserve offsets and the low bits of products", () => {
    const p: number = powerOfTwo(27);
    for (const [base, x, z, expected] of [
      [plane(1, M, -M), 1, 1, 1],
      [plane(1, M, -M + 2 * p), 1, 1, 2 * p + 1],
      [plane(-2 * M, p + 1, 0), p - 1, 1, -1],
      [plane(1, 1, -1), M, M, 1],
      [plane(0, Number.MIN_VALUE, Number.MIN_VALUE), 0.5, 0.5, Number.MIN_VALUE],
      [plane(1, Number.MAX_VALUE, -Number.MAX_VALUE), 2, 2, 1],
    ] as const) {
      checkHeight(base, x, z, expected);
      for (const relief of [
        base,
        { kind: "shaped", base, order: "noise-then-shapes" },
        { kind: "shaped", base, order: "shapes-then-noise" },
      ] as const) {
        const rule = graded(relief);
        rule.extent = { x, z, width: 4, depth: 4 };
        checkHeight(rule, x, z, expected);
        assert.deepEqual(prepareGradedGround(rule).at(x, z), {
          value: expected, x: base.slopeX, z: base.slopeZ,
        });
      }
    }
  });

  test("the bed, cut, fill and shaped extrema agree at the only extreme corner", () => {
    for (const sign of [1, -1]) {
      const height = plane(sign, sign * M, -sign * M);
      const rule = graded(plane(0, 0, 0), [
        { polygon: CORNERS, height, margin: 0, cut: 2 * M, fill: 2 * M },
      ]);
      const ground = prepareGradedGround(rule);
      const bed = ground.beds[0]!;
      const slope = { value: sign, x: height.slopeX, z: height.slopeZ };
      assert.deepEqual(bed.plane(1, 1), slope);
      assert.deepEqual(bed.cut.at(1, 1), slope);
      assert.deepEqual(bed.fill.at(1, 1), slope);
      assert.deepEqual(ground.at(1, 1), slope);
      checkHeight(rule, 1, 1, sign);
      assert.equal(sign > 0 ? bed.reach.highest : bed.reach.lowest, sign);
      const range = shapedRelief.heightRange(
        { kind: "shaped", base: height, order: "shapes-then-noise" }, CORNERS,
      );
      assert.equal(sign > 0 ? range.max : range.min, sign);
    }
  });

  test("bounds round outwards even when the nearest height rounds inwards", () => {
    for (const sign of [1, -1]) {
      const base = plane(sign, sign * M, 0);
      const bed = prepareGroundBed({
        polygon: CORNERS, height: base, margin: 0, cut: 2 * M, fill: 2 * M,
      });
      assert.equal(bed.plane(1, 1).value, sign * M);
      assert.equal(sign > 0 ? bed.reach.highest : bed.reach.lowest, sign * (M + 2));
      const range = shapedRelief.heightRange(
        { kind: "shaped", base, order: "noise-then-shapes" }, CORNERS,
      );
      assert.equal(sign > 0 ? range.max : range.min, sign * (M + 2));
    }
  });

  test("small noise expands both authored height limits before rounding", () => {
    const range = shapedRelief.heightRange({
      kind: "shaped", base: plane(0, 0, 0), order: "shapes-then-noise",
      lines: [{ points: CORNERS.slice(0, 2), heights: [-M, M], falloffWidth: 1 }],
      noise: {
        kind: "noise", originX: 0, originZ: 0, mean: 0, wavelength: 1,
        octaves: 1, roughness: 0.5, amplitude: 0.25, seed: "0000000000000001",
      },
    }, CORNERS);
    assert.deepEqual(range, { min: -M - 2, max: M + 2 });
  });

  test("a clockwise bed keeps its inside at a translated world origin", () => {
    const bed = prepareGroundBed({
      polygon: [
        { x: M, z: M }, { x: M, z: M + 4 },
        { x: M + 4, z: M + 4 }, { x: M + 4, z: M },
      ],
      height: plane(1, 1, -1), margin: 0, cut: 2, fill: 2,
    });
    assert.equal(bed.distance(M + 2, M + 2), 0);
    assert.equal(bed.cut.at(M + 2, M + 2).value, 1);
    assert.equal(bed.fill.at(M + 2, M + 2).value, 1);
    assert.equal(bed.reach.lowest, -3);
    assert.equal(bed.reach.highest, 5);
  });
});
