import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidCycleRemoved } from "./solidCycleRemoved";

describe("solidCycleRemoved", () => {
  const ccw: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const cw: [number, number][] = [...ccw].reverse();
  test("a hole removes the left of positive-area chords, an island the right", () => {
    assert.equal(solidCycleRemoved({ kind: "hole", chart: ccw }), 1);
    assert.equal(solidCycleRemoved({ kind: "hole", chart: cw }), -1);
    assert.equal(solidCycleRemoved({ kind: "island", chart: ccw }), -1);
    assert.equal(solidCycleRemoved({ kind: "island", chart: cw }), 1);
  });

  test("a start cycle removes below its rising phase and an end cycle above", () => {
    const rising: [number, number][] = [[0, 0], [0, 1], [0, 2]];
    const falling: [number, number][] = [...rising].reverse();
    assert.equal(solidCycleRemoved({ kind: "start", chart: rising }), 1);
    assert.equal(solidCycleRemoved({ kind: "start", chart: falling }), -1);
    assert.equal(solidCycleRemoved({ kind: "end", chart: rising }), -1);
  });
});
