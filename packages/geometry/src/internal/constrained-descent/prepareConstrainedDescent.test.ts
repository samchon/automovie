import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { ConstrainedRow } from "./ConstrainedRow";
import type { IConstrainedGroup } from "./IConstrainedGroup";
import { prepareConstrainedDescent } from "./prepareConstrainedDescent";

interface IRow {
  readonly kind: number;
  /** Value and slope over the variables of the group's blocks. */
  at(x: readonly number[]): readonly [number, readonly number[]];
}

/** One group per list of rows, each over whole blocks. */
const problem = (sizes: readonly number[], lists: readonly { blocks: readonly number[]; rows: readonly IRow[] }[]) => {
  const starts: number[] = sizes.map((_, i) => sizes.slice(0, i).reduce((a, b) => a + b, 0));
  const groups: IConstrainedGroup[] = lists.map(({ blocks, rows }) => ({
    blocks, kinds: Uint8Array.from(rows, ({ kind }) => kind), values: new Float64Array(rows.length),
    slopes: new Float64Array(rows.length * blocks.reduce((sum, block) => sum + sizes[block]!, 0)),
  }));
  let last: Float64Array = new Float64Array(0);
  const each = (use: (group: IConstrainedGroup, row: number, value: number, slope: readonly number[]) => void): void =>
    lists.forEach(({ blocks, rows }, g) => {
      const x: number[] = blocks.flatMap((block) => [...last.subarray(starts[block]!, starts[block]! + sizes[block]!)]);
      rows.forEach(({ at }, r) => use(groups[g]!, r, ...at(x)));
    });
  return {
    sizes, groups,
    read(point: Float64Array) {
      last = Float64Array.from(point);
      each((group, row, value) => { group.values[row] = value; });
    },
    slope: () => each((group, row, _value, slope) => group.slopes.set(slope, row * slope.length)),
  };
};
const { equal, atMost, preferred } = ConstrainedRow;
/** Hand of a planar two-link arm, both links 0.3 m, angles in radians, rows in millimetres. */
const reach = (x: number, y: number): readonly IRow[] => [
  { kind: equal, at: ([a = 0, b = 0]) => [300 * (Math.cos(a) + Math.cos(a + b)) - x,
    [-300 * (Math.sin(a) + Math.sin(a + b)), -300 * Math.sin(a + b)]] },
  { kind: equal, at: ([a = 0, b = 0]) => [300 * (Math.sin(a) + Math.sin(a + b)) - y,
    [300 * (Math.cos(a) + Math.cos(a + b)), 300 * Math.cos(a + b)]] },
];

describe("prepareConstrainedDescent", () => {
  it("finds the least change on a line, the known projection", () => {
    // Nearest point of x + 2y + 2z = 9 to the origin is (1, 2, 2).
    const descend = prepareConstrainedDescent(problem([3], [{ blocks: [0], rows: [
      { kind: equal, at: ([x = 0, y = 0, z = 0]) => [x + 2 * y + 2 * z - 9, [1, 2, 2]] }] }]));
    const { termination, point, forces } = descend(new Float64Array(3), 50);
    assert.equal(termination, "solved");
    [1, 2, 2].forEach((value, i) => assert.ok(Math.abs(point[i]! - value) < 0.01, `${point[i]}`));
    // Stationary: the point plus the pushed slope is zero.
    assert.ok(Math.abs(forces[0]![0]! + 1) < 0.02);
  });

  it("stays on a bound that opposes the least change and ignores a loose one", () => {
    const descend = prepareConstrainedDescent(problem([1, 1], [
      { blocks: [0, 1], rows: [{ kind: equal, at: ([x = 0, y = 0]) => [x + y - 4, [1, 1]] }] },
      { blocks: [0], rows: [{ kind: atMost, at: ([x = 0]) => [x - 1, [1]] }, { kind: atMost, at: ([x = 0]) => [x - 50, [1]] }] },
    ]));
    const { termination, point, forces } = descend(new Float64Array(2), 80);
    assert.equal(termination, "solved");
    assert.ok(Math.abs(point[0]! - 1) < 0.02 && Math.abs(point[1]! - 3) < 0.02, `${point}`);
    assert.ok(forces[1]![0]! > 1);
    assert.equal(forces[1]![1], 0);
  });

  it("weighs a preference against the change instead of enforcing it", () => {
    const descend = prepareConstrainedDescent(problem([1], [{ blocks: [0], rows: [
      { kind: preferred, at: ([x = 0]) => [x - 2, [1]] }] }]));
    const { termination, point } = descend(new Float64Array(1), 20);
    assert.equal(termination, "solved");
    assert.ok(Math.abs(point[0]! - 1) < 1e-3);
  });

  it("moves the block whose change costs less", () => {
    // Least x² + 3y² on x + y = 4 is (3, 1).
    const least = prepareConstrainedDescent({ weights: [1, 3], ...problem([1, 1], [{ blocks: [0, 1], rows: [
      { kind: equal, at: ([x = 0, y = 0]) => [x + y - 4, [1, 1]] }] }]) });
    const { termination, point } = least(new Float64Array(2), 50);
    assert.equal(termination, "solved");
    [3, 1].forEach((value, i) => assert.ok(Math.abs(point[i]! - value) < 0.02, `${point}`));
  });

  it("reaches a place with a curved chain inside its joint bounds", () => {
    const descend = prepareConstrainedDescent(problem([2], [{ blocks: [0], rows: [...reach(300, 300),
      { kind: atMost, at: ([, b = 0]) => [-b * 100, [0, -100]] }] }]));
    const { termination, point, trials } = descend(Float64Array.of(0.2, 0.4), 100);
    assert.equal(termination, "solved");
    assert.ok(Math.abs(point[0]!) < 1e-3 && Math.abs(point[1]! - Math.PI / 2) < 1e-3, `${point}`);
    assert.ok(trials < 40, `${trials}`);
  });

  it("sees the met rows that a step would break", () => {
    // Eight straight shares of one sum, each under its own steep bound. Every
    // model is exact here, so a round takes no more than its first steps.
    const shares: readonly number[] = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 2, 2];
    const descend = prepareConstrainedDescent(problem([8], [{ blocks: [0], rows: [
      { kind: equal, at: (x) => [100 * (x.reduce((a, b) => a + b, 0) - 4), x.map(() => 100)] },
      ...shares.map((share, i): IRow => ({ kind: atMost, at: (x) => [100 * (x[i]! - share), x.map((_, j) => i === j ? 100 : 0)] })),
    ] }]));
    const { termination, point, trials } = descend(new Float64Array(8), 100);
    assert.equal(termination, "solved");
    // The bounded six stand at their bounds and the free two share the rest.
    [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.95, 0.95].forEach((value, i) => assert.ok(Math.abs(point[i]! - value) < 1e-3, `${point}`));
    assert.ok(trials <= 10, `${trials}`);
  });

  it("ends where an inequality rests at its bound with nothing pressing it", () => {
    const descend = prepareConstrainedDescent(problem([2], [{ blocks: [0], rows: [
      { kind: equal, at: ([x = 0, y = 0]) => [100 * (x + y - 2), [100, 100]] },
      { kind: atMost, at: ([x = 0, y = 0]) => [100 * (x - y), [100, -100]] },
      { kind: atMost, at: ([x = 0, y = 0]) => [100 * (y - x), [-100, 100]] },
    ] }]));
    const { termination, point } = descend(new Float64Array(2), 50);
    assert.equal(termination, "solved");
    for (const value of point) assert.ok(Math.abs(value - 1) < 1e-3, `${point}`);
  });

  it("proves an unreachable place infeasible and names the rows that oppose", () => {
    const descend = prepareConstrainedDescent(problem([2], [{ blocks: [0], rows: reach(700, 0) }]));
    const { termination, violation, trials } = descend(Float64Array.of(0.3, 0.2), 200);
    assert.equal(termination, "infeasible", `${violation} after ${trials}`);
    // The stretched arm ends 100 mm short.
    assert.ok(Math.abs(violation - 100) < 1, `${violation}`);
    assert.ok(trials < 200);
  });

  it("says undecided when the trials run out", () => {
    const descend = prepareConstrainedDescent(problem([2], [{ blocks: [0], rows: reach(300, 300) }]));
    const { termination, trials } = descend(Float64Array.of(0.2, 0.4), 1);
    assert.equal(termination, "undecided");
    assert.equal(trials, 1);
  });

  it("carries a shared unknown through every key that reads it", () => {
    // Three keys whose arms hold one handle place, block 3, the outer two pulled apart.
    const keys: readonly number[] = [0, 1, 2];
    const hold = (wish: number): readonly IRow[] => [
      { kind: equal, at: ([a = 0, h = 0]) => [100 * (a - h - wish), [100, -100]] },
    ];
    const descend = prepareConstrainedDescent(problem([1, 1, 1, 1],
      keys.map((key) => ({ blocks: [key, 3], rows: hold(key - 1) }))));
    const { termination, point } = descend(new Float64Array(4), 60);
    assert.equal(termination, "solved");
    [-1, 0, 1, 0].forEach((value, i) => assert.ok(Math.abs(point[i]! - value) < 1e-3, `${point}`));
  });

  it("gives the same bits for the same problem", () => {
    const run = () => prepareConstrainedDescent(problem([2], [{ blocks: [0], rows: reach(200, 350) }]))(
      Float64Array.of(0.2, 0.4), 100).point;
    assert.deepEqual(run(), run());
  });
});
