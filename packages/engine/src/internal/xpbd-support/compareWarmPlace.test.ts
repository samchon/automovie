import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import { compareWarmPlace } from "./compareWarmPlace";

describe("compareWarmPlace", () => {
  test("orders by kind, owner, group and row in turn", () => {
    const places: AutoMovieEngineXpbdSupportRows.WarmPlace[] = [
      [1, 0, 0, 0],
      [0, 2, 0, 0],
      [0, 1, 3, 0],
      [0, 1, 2, 5],
      [0, 1, 2, 4],
    ];
    assert.deepEqual([...places].sort(compareWarmPlace), [
      [0, 1, 2, 4],
      [0, 1, 2, 5],
      [0, 1, 3, 0],
      [0, 2, 0, 0],
      [1, 0, 0, 0],
    ]);
  });

  test("ties equal places", () => {
    assert.equal(compareWarmPlace([2, 3, 4, 5], [2, 3, 4, 5]), 0);
  });
});
