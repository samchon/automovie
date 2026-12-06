import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareInner } from "./prepareInner";

describe("prepareInner", () => {
  test("frees every waypoint but the two fixed ends of a closed span", () => {
    const inner = prepareInner({ n: 5, open: false });
    assert.deepEqual([0, 1, 2, 3, 4].map(inner), [false, true, true, true, false]);
  });

  test("frees the last waypoint of an open span too", () => {
    const inner = prepareInner({ n: 5, open: true });
    assert.deepEqual([0, 1, 2, 3, 4].map(inner), [false, true, true, true, true]);
  });

  test("frees none of a closed span of two waypoints", () => {
    const inner = prepareInner({ n: 2, open: false });
    assert.deepEqual([0, 1].map(inner), [false, false]);
  });

  test("frees nothing off the grid", () => {
    const inner = prepareInner({ n: 4, open: true });
    assert.deepEqual([-1, 4].map(inner), [false, false]);
  });
});
