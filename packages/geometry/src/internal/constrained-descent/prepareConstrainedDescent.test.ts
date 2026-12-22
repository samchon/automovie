import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { ConstrainedRow } from "./ConstrainedRow";
import type { IConstrainedGroup } from "./IConstrainedGroup";
import type { IConstrainedPart } from "./IConstrainedPart";
import { prepareConstrainedDescent } from "./prepareConstrainedDescent";

interface IRow {
  readonly kind: number;
  /** Value and slope over the variables of the group's blocks. */
  at(x: readonly number[]): readonly [number, readonly number[]];
}

/** One group per list of rows. Its parts read whole blocks unless they state weighted sums. */
const problem = (sizes: readonly number[], lists: readonly {
  blocks?: readonly number[]; parts?: readonly IConstrainedPart[]; rows: readonly IRow[];
}[]) => {
  const starts: number[] = sizes.map((_, i) => sizes.slice(0, i).reduce((a, b) => a + b, 0));
  const groups: IConstrainedGroup[] = lists.map(({ blocks = [], rows,
    parts = blocks.map((block) => ({ size: sizes[block]!, terms: [{ block, weight: 1 }] })) }) => ({
    parts, kinds: Uint8Array.from(rows, ({ kind }) => kind), values: new Float64Array(rows.length),
    slopes: new Float64Array(rows.length * parts.reduce((sum, { size }) => sum + size, 0)),
  }));
  let last: Float64Array = new Float64Array(0);
  const each = (use: (group: IConstrainedGroup, row: number, value: number, slope: readonly number[]) => void): void =>
    lists.forEach(({ rows }, g) => {
      const x: number[] = groups[g]!.parts.flatMap(({ size, terms }) => Array.from({ length: size },
        (_, i) => terms.reduce((sum, { block, weight }) => sum + weight * last[starts[block]! + i]!, 0)));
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
    const { termination, point, held } = descend({ point: new Float64Array(3) }, 50);
    assert.equal(termination, "solved");
    [1, 2, 2].forEach((value, i) => assert.ok(Math.abs(point[i]! - value) < 0.01, `${point[i]}`));
    // Stationary: the point plus the pushed slope is zero. What the row is still missed by pushes at its penalty.
    const push: number = held[0]!.forces[0]! + held[0]!.penalty * (point[0]! + 2 * point[1]! + 2 * point[2]! - 9);
    assert.ok(Math.abs(push + 1) < 0.02, `${push}`);
  });

  it("stays on a bound that opposes the least change and ignores a loose one", () => {
    const descend = prepareConstrainedDescent(problem([1, 1], [
      { blocks: [0, 1], rows: [{ kind: equal, at: ([x = 0, y = 0]) => [x + y - 4, [1, 1]] }] },
      { blocks: [0], rows: [{ kind: atMost, at: ([x = 0]) => [x - 1, [1]] }, { kind: atMost, at: ([x = 0]) => [x - 50, [1]] }] },
    ]));
    const { termination, point, held } = descend({ point: new Float64Array(2) }, 80);
    assert.equal(termination, "solved");
    assert.ok(Math.abs(point[0]! - 1) < 0.02 && Math.abs(point[1]! - 3) < 0.02, `${point}`);
    assert.ok(held[1]!.forces[0]! > 1);
    assert.equal(held[1]!.forces[1], 0);
  });

  it("weighs a preference against the change instead of enforcing it", () => {
    const descend = prepareConstrainedDescent(problem([1], [{ blocks: [0], rows: [
      { kind: preferred, at: ([x = 0]) => [x - 2, [1]] }] }]));
    const { termination, point } = descend({ point: new Float64Array(1) }, 20);
    assert.equal(termination, "solved");
    assert.ok(Math.abs(point[0]! - 1) < 1e-3);
  });

  it("moves the block whose change costs less", () => {
    // Least x² + 3y² on x + y = 4 is (3, 1).
    const least = prepareConstrainedDescent({ weights: [1, 3], ...problem([1, 1], [{ blocks: [0, 1], rows: [
      { kind: equal, at: ([x = 0, y = 0]) => [x + y - 4, [1, 1]] }] }]) });
    const { termination, point } = least({ point: new Float64Array(2) }, 50);
    assert.equal(termination, "solved");
    [3, 1].forEach((value, i) => assert.ok(Math.abs(point[i]! - value) < 0.02, `${point}`));
  });

  it("reaches a place with a curved chain inside its joint bounds", () => {
    const descend = prepareConstrainedDescent(problem([2], [{ blocks: [0], rows: [...reach(300, 300),
      { kind: atMost, at: ([, b = 0]) => [-b * 100, [0, -100]] }] }]));
    const { termination, point, trials, violation } = descend({ point: Float64Array.of(0.2, 0.4) }, 100);
    assert.equal(termination, "solved", `${violation} at ${point} after ${trials}`);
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
    const { termination, point, trials } = descend({ point: new Float64Array(8) }, 100);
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
    const { termination, point } = descend({ point: new Float64Array(2) }, 50);
    assert.equal(termination, "solved");
    for (const value of point) assert.ok(Math.abs(value - 1) < 1e-3, `${point}`);
  });

  it("proves an unreachable place infeasible and names the rows that oppose", () => {
    const descend = prepareConstrainedDescent(problem([2], [{ blocks: [0], rows: reach(700, 0) }]));
    const { termination, violation, trials } = descend({ point: Float64Array.of(0.3, 0.2) }, 200);
    assert.equal(termination, "infeasible", `${violation} after ${trials}`);
    // The stretched arm ends 100 mm short.
    assert.ok(Math.abs(violation - 100) < 1, `${violation}`);
    assert.ok(trials < 200);
  });

  it("does not call a limit out of reach because it comes slowly", () => {
    // A row so flat that a tenfold penalty takes only a twentieth of its violation. The least change that meets it is ten.
    const flat = prepareConstrainedDescent(problem([1], [{ blocks: [0], rows: [{ kind: equal, at: ([x = 0]) => [0.02 * x - 0.2, [0.02]] }] }]));
    const { termination, point } = flat({ point: new Float64Array(1) }, 400);
    assert.equal(termination, "solved");
    assert.ok(Math.abs(point[0]! - 10) <= 0.5, `${point}`);
  });

  it("says undecided when the steps run out", () => {
    const descend = prepareConstrainedDescent(problem([2], [{ blocks: [0], rows: reach(300, 300) }]));
    const { termination, trials, steps } = descend({ point: Float64Array.of(0.2, 0.4) }, 1);
    assert.equal(termination, "undecided");
    assert.equal(trials, 1);
    assert.equal(steps, 1);
  });

  it("counts every turn of the active rows against its budget", () => {
    // Each share turns into a pressing bound on the way, and each turn solves the system anew.
    const rows: readonly IRow[] = [
      { kind: equal, at: (x) => [100 * (x.reduce((a, b) => a + b, 0) - 8), x.map(() => 100)] },
      ...[0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((share, i): IRow => ({ kind: atMost,
        at: (x) => [100 * (x[i]! - share), x.map((_, j) => i === j ? 100 : 0)] }))];
    const run = (budget: number) => prepareConstrainedDescent(problem([8], [{ blocks: [0], rows }]))(
      { point: new Float64Array(8) }, budget);
    const free = run(1000);
    assert.equal(free.termination, "solved");
    assert.ok(free.steps > free.trials, `${free.steps}, ${free.trials}`);
    for (const budget of [1, 2, 3, free.steps - 1]) {
      const { steps, termination } = run(budget);
      assert.ok(steps <= budget, `${steps} of ${budget}`);
      assert.notEqual(termination, "infeasible");
    }
  });

  it("carries a shared unknown through every key that reads it", () => {
    // Three keys whose arms hold one handle place, block 3, the outer two pulled apart.
    const keys: readonly number[] = [0, 1, 2];
    const hold = (wish: number): readonly IRow[] => [
      { kind: equal, at: ([a = 0, h = 0]) => [100 * (a - h - wish), [100, -100]] },
    ];
    const descend = prepareConstrainedDescent(problem([1, 1, 1, 1],
      keys.map((key) => ({ blocks: [key, 3], rows: hold(key - 1) }))));
    const { termination, point } = descend({ point: new Float64Array(4) }, 60);
    assert.equal(termination, "solved");
    [-1, 0, 1, 0].forEach((value, i) => assert.ok(Math.abs(point[i]! - value) < 1e-3, `${point}`));
  });

  it("asks a weighted sum of blocks of every block that it reads", () => {
    // The least change with x/4 + 3y/4 = 5 is 8 (1/4, 3/4), and with x = y it is (5, 5).
    const mean: IConstrainedPart = { size: 1, terms: [{ block: 0, weight: 0.25 }, { block: 1, weight: 0.75 }] };
    const asked: IRow = { kind: equal, at: ([m = 0]) => [100 * (m - 5), [100]] };
    const alone = prepareConstrainedDescent(problem([1, 1], [{ parts: [mean], rows: [asked] }]))(
      { point: new Float64Array(2) }, 50);
    assert.equal(alone.termination, "solved");
    [2, 6].forEach((value, i) => assert.ok(Math.abs(alone.point[i]! - value) < 0.02, `${alone.point}`));
    // Two parts of one group read the same blocks, so their product fills both sides of a diagonal block.
    const apart: IConstrainedPart = { size: 1, terms: [{ block: 0, weight: 1 }, { block: 1, weight: -1 }] };
    const both = prepareConstrainedDescent(problem([1, 1], [{ parts: [mean, apart], rows: [
      { kind: equal, at: ([m = 0]) => [100 * (m - 5), [100, 0]] },
      { kind: equal, at: ([, d = 0]) => [100 * d, [0, 100]] },
      { kind: equal, at: ([m = 0, d = 0]) => [100 * (m + d - 5), [100, 100]] }] }]))({ point: new Float64Array(2) }, 50);
    assert.equal(both.termination, "solved");
    for (const value of both.point) assert.ok(Math.abs(value - 5) < 0.02, `${both.point}`);
  });

  it("leaves columns that no block feeds as they are given", () => {
    // The least change with x + 2y = 5 is (1, 2). The third column is held, and its steep slope and curvature move nothing.
    const { groups: [group], ...rest } = problem([2], [{ rows: [
      { kind: equal, at: ([x = 0, y = 0]) => [x + 2 * y - 5, [1, 2, 1000]] }],
    parts: [{ size: 2, terms: [{ block: 0, weight: 1 }] }, { size: 1, terms: [] }] }]);
    const bend = (forces: Float64Array, matrix: Float64Array): void => {
      for (const at of [2, 5, 6, 7, 8]) matrix[at]! += 1000 * forces[0]!;
    };
    const { termination, point } = prepareConstrainedDescent({ ...rest, groups: [{ ...group!, bend }] })(
      { point: new Float64Array(2) }, 50);
    assert.equal(termination, "solved");
    [1, 2].forEach((value, i) => assert.ok(Math.abs(point[i]! - value) < 0.01, `${point}`));
  });

  it("leaves the other groups met where one cannot hold", () => {
    // The first block cannot be 1 and 3 at once. The second can be 2, and is.
    const { termination, point, violation } = prepareConstrainedDescent(problem([1, 1], [
      { blocks: [0], rows: [1, 3].map((wish): IRow => ({ kind: equal, at: ([x = 0]) => [100 * (x - wish), [100]] })) },
      { blocks: [1], rows: [{ kind: equal, at: ([y = 0]) => [100 * (y - 2), [100]] }] },
    ]))({ point: new Float64Array(2) }, 200);
    assert.equal(termination, "infeasible");
    // The least violation lies halfway, one unit of 100 rows from each.
    assert.ok(Math.abs(violation - 100) < 1, `${violation}`);
    assert.ok(Math.abs(point[1]! - 2) <= 0.01, `${point}`);
  });

  it("follows a curved row to the least change without creeping along it", () => {
    // On the circle x² + y² = 4 the change x² + 1.05 y² is least at (2, 0). Along the
    // circle the row alone leaves 0.05 of the 1.05 that the slopes see.
    const circle: IRow = { kind: equal, at: ([x = 0, y = 0]) => [250 * (x * x + y * y - 4), [500 * x, 500 * y]] };
    const start = { point: Float64Array.of(1, 1.6) };
    const run = (curved: boolean) => {
      const { groups: [group], ...rest } = problem([1, 1], [{ blocks: [0, 1], rows: [circle] }]);
      const bend = (forces: Float64Array, matrix: Float64Array): void => {
        for (const i of [0, 3]) matrix[i]! += 500 * forces[0]!;
      };
      return prepareConstrainedDescent({ ...rest, weights: [1, 1.05], groups: [curved ? { ...group!, bend } : group!] })(start, 300);
    };
    const known = run(true), straight = run(false);
    assert.equal(known.termination, "solved");
    [2, 0].forEach((value, i) => assert.ok(Math.abs(known.point[i]! - value) < 0.02, `${known.point}`));
    assert.ok(known.trials <= 20 && known.trials < straight.trials / 2, `${known.trials}, ${straight.trials}`);
  });

  it("goes on from what an earlier descent held", () => {
    const descend = prepareConstrainedDescent(problem([2], [{ blocks: [0], rows: reach(200, 350) }]));
    const first = descend({ point: Float64Array.of(0.2, 0.4) }, 100);
    assert.equal(first.termination, "solved");
    const kept: number[] = [...first.held[0]!.forces];
    const again = descend(first, 100);
    assert.equal(again.termination, "solved");
    assert.ok(again.trials <= 1, `${again.trials}`);
    assert.deepEqual([...first.held[0]!.forces], kept);
  });

  it("gives the same bits for the same problem", () => {
    const run = () => prepareConstrainedDescent(problem([2], [{ blocks: [0], rows: reach(200, 350) }]))(
      { point: Float64Array.of(0.2, 0.4) }, 100).point;
    assert.deepEqual(run(), run());
  });
});
