import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFirstContaining } from "./prepareFirstContaining";

interface IEntry {
  name: string;
  start: number;
  end: number;
}

function entry(name: string, start: number, end: number): IEntry {
  return { name, start, end };
}

/** The definition: the first listed interval with `start <= t < end`. */
function oracle(intervals: readonly IEntry[], t: number): string | undefined {
  return intervals.find(({ start, end }) => start <= t && t < end)?.name;
}

describe("prepareFirstContaining", () => {
  test("lets the earliest-listed interval win where intervals nest", () => {
    const read = prepareFirstContaining([entry("inner", 2, 4), entry("outer", 0, 10)]);
    for (const [t, name] of [
      [-1, undefined],
      [0, "outer"],
      [2, "inner"],
      [3.5, "inner"],
      [4, "outer"],
      [9.75, "outer"],
      [10, undefined],
    ] as const)
      assert.equal(read(t)?.name, name, `at ${t}`);
    // Listed the other way, the outer interval hides the inner one.
    assert.equal(prepareFirstContaining([entry("outer", 0, 10), entry("inner", 2, 4)])(3)?.name, "outer");
  });

  test("holds a half-open window for one interval and none for an empty one", () => {
    const single = prepareFirstContaining([entry("only", 1, 2)]);
    assert.equal(single(1)?.name, "only");
    assert.equal(single(2), undefined);
    const empty = prepareFirstContaining([entry("point", 1, 1), entry("reversed", 3, 2)]);
    for (const t of [1, 2, 2.5, 3]) assert.equal(empty(t), undefined);
    assert.equal(prepareFirstContaining([])(0), undefined);
  });

  test("reads touching sorted intervals at their shared ends", () => {
    const read = prepareFirstContaining([entry("a", 0, 1), entry("b", 1, 3), entry("c", 5, 6)]);
    for (const [t, name] of [
      [0, "a"],
      [1, "b"],
      [3, undefined],
      [4, undefined],
      [5, "c"],
      [6, undefined],
    ] as const)
      assert.equal(read(t)?.name, name, `at ${t}`);
  });

  test("matches the definition at every end and gap of overlapping intervals", () => {
    const intervals: readonly IEntry[] = [
      entry("p", 3, 7),
      entry("q", 0, 4),
      entry("empty", 5, 5),
      entry("r", 6, 12),
      entry("s", 2, 3),
      entry("t", 0, 12),
      entry("u", 9, 10),
    ];
    const read = prepareFirstContaining(intervals);
    for (let t: number = -1; t <= 13; t += 0.5)
      assert.equal(read(t)?.name, oracle(intervals, t), `at ${t}`);
  });
});
