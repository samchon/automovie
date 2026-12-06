import type { IAutoMovieHeightRule, IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
});
