import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHeightRule, IAutoMovieViolationAppendSink } from "@automovie/interface";

import { validateSurfaceHeightRule } from "./validateSurfaceHeightRule";

function check(rule: object): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const out = { push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) };
  validateSurfaceHeightRule(rule as IAutoMovieHeightRule, "$h", out as unknown as IAutoMovieViolationAppendSink);
  return items;
}

const grid = (over: object): object => ({
  kind: "heightfield",
  originX: 0,
  originZ: 0,
  spacingX: 1,
  spacingZ: 1,
  columns: 2,
  rows: 2,
  samples: [0, 0, 0, 0],
  ...over,
});

describe("validateSurfaceHeightRule", (): void => {
  test("a constant or a plane needs no grid", (): void => {
    assert.deepEqual(check({ kind: "constant", height: 0 }), []);
    assert.deepEqual(check({ kind: "plane" }), []);
  });

  test("a 2 by 2 grid of four samples is valid", (): void => {
    assert.deepEqual(check(grid({})), []);
  });

  test("reports both spacings and both dimensions before stopping", (): void => {
    assert.deepEqual(check(grid({ spacingX: 0, spacingZ: -1, columns: 1, rows: 1.5 })), [
      ["$h.spacingX", 0],
      ["$h.spacingZ", -1],
      ["$h.columns", 1],
      ["$h.rows", 1.5],
    ]);
  });

  test("needs exactly columns × rows samples, and then stops", (): void => {
    assert.deepEqual(check(grid({ samples: [0, 0, 0], spacingX: 0 })), [
      ["$h.spacingX", 0],
      ["$h.samples", 3],
    ]);
  });

  test("checks each valid axis for distinct finite knots", (): void => {
    assert.deepEqual(check(grid({ originZ: 2 ** 53 })), [["$h.spacingZ", 1]]);
    // An invalid spacing is not checked again for knots.
    assert.deepEqual(check(grid({ spacingX: 0, originX: Number.MAX_VALUE })), [["$h.spacingX", 0]]);
  });

  describe("graded", (): void => {
    const bed = (x: number, originHeight: number, over: object = {}): object => ({
      polygon: [{ x, z: 0 }, { x: x + 4, z: 0 }, { x: x + 4, z: 4 }, { x, z: 4 }],
      height: { kind: "plane", originHeight, slopeX: 0, slopeZ: 0 },
      margin: 0,
      cut: 0.5,
      fill: 0.5,
      ...over,
    });
    const graded = (over: object): object => ({
      kind: "graded",
      extent: { x: 0, z: 0, width: 20, depth: 4 },
      relief: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
      beds: [],
      tolerance: 0.01,
      ...over,
    });

    test("admits beds whose verges end before the next one", (): void => {
      assert.deepEqual(check(graded({ beds: [bed(0, 1), bed(6, 0)] })), []);
    });

    test("reports every verge that runs past another bed, with the height", (): void => {
      // 2 m apart at a rate of 0.5, the beds may differ by 1 m: 2 m leaves 1 m.
      assert.deepEqual(check(graded({ beds: [bed(0, 2), bed(6, 0)] })), [
        ["$h.beds[1]", 1],
        ["$h.beds[0]", 1],
      ]);
    });

    test("reports a bent polygon, a margin about a slope and a slope past its verge", (): void => {
      const climb = { kind: "plane", originHeight: 0, slopeX: 0.5, slopeZ: 0 };
      const bent = [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 1, z: 1 }, { x: 0, z: 4 }];
      assert.deepEqual(
        check(
          graded({
            beds: [bed(0, 0, { polygon: bent }), bed(6, 0, { height: climb, margin: 1 }), bed(12, 0, { height: climb })],
          }),
        ),
        [
          ["$h.beds[0].polygon", bent],
          ["$h.beds[1].margin", 1],
          ["$h.beds[2].height", 0.5],
        ],
      );
    });

    test("reports sizes and noise outside their ranges", (): void => {
      assert.deepEqual(
        check(
          graded({
            tolerance: 0,
            relief: { kind: "noise", seed: "1", wavelength: 0, octaves: 0, roughness: 1 },
          }),
        ),
        [
          ["$h.tolerance", 0],
          ["$h.relief.wavelength", 0],
          ["$h.relief.octaves", 0],
          ["$h.relief.roughness", 1],
          ["$h.relief.seed", "1"],
        ],
      );
    });
  });
});
