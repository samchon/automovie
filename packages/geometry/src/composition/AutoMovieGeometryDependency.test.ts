import type {
  IAutoMovieDependencyError,
  IAutoMovieDependencyPlan,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryDependency } from "./AutoMovieGeometryDependency";

test("captures preserve scalar identity, missing fields and holes across detached edits", (): void => {
  const input: { x: number; optional?: undefined; rows: (number | undefined)[] } =
    { x: -0, rows: new Array(2) };
  const first = AutoMovieGeometryDependency.capture(input);
  assert.equal(AutoMovieGeometryDependency.capture(structuredClone(input), first), first);
  input.x = 0;
  const second = AutoMovieGeometryDependency.capture(input, first);
  assert.notEqual(second, first);
  assert.ok(Object.is(first.x, -0));
  assert.equal(second.rows, first.rows);
  input.optional = undefined;
  const third = AutoMovieGeometryDependency.capture(input, second);
  assert.notEqual(third, second);
  assert.equal(Object.hasOwn(second, "optional"), false);
  input.rows[0] = undefined;
  const fourth = AutoMovieGeometryDependency.capture(input, third);
  assert.notEqual(fourth.rows, third.rows);
  assert.equal(0 in third.rows, false);
  assert.ok(Object.isFrozen(fourth.rows));
});

/** Require the whole requested result. */
function use<T>(result: IAutoMovieResult<T, IAutoMovieDependencyError, null>): T {
  assert.ok(result.success);
  return result.value;
}

/** A failed query must never publish a partial order. */
function refusal(
  result: IAutoMovieResult<unknown, IAutoMovieDependencyError, null>,
): IAutoMovieDependencyError {
  assert.ok(!result.success);
  assert.equal(result.value, null);
  return result.errors[0]!;
}

test("a first reverse query sees the original ordered diamond after the caller edits its rows", (): void => {
  const rows: number[][] = [[], [0, 0], [0], [1, 2], [2]];
  const plan: IAutoMovieDependencyPlan = use(AutoMovieGeometryDependency.prepare(rows));
  assert.deepEqual(use(plan.select([3])), [0, 1, 2, 3]);
  assert.deepEqual(use(plan.affected([])), []);
  assert.deepEqual(refusal(plan.affected([5])).witness, [5]);
  for (const row of rows) row.length = 0;
  assert.deepEqual(use(plan.affected([2])), [2, 3, 4]);
  assert.deepEqual(use(plan.affected([1])), [1, 3]);
  assert.deepEqual(use(plan.affected([0])), [0, 1, 2, 3, 4]);
});

test("a newly ready lower ordinal precedes an older ready slot", (): void => {
  const rows: number[][] = [[3, 3], [], [3], [], [0, 2]];
  const plan: IAutoMovieDependencyPlan = use(AutoMovieGeometryDependency.prepare(rows));
  rows[0]!.length = 0;
  rows[1]!.push(4);
  rows.length = 0;
  assert.deepEqual(use(plan.select([4, 1, 4])), [1, 3, 0, 2, 4]);
  assert.deepEqual(use(plan.affected([3, 3])), [3, 0, 2, 4]);
  assert.deepEqual(use(plan.select([0])), [3, 0]);
  assert.deepEqual(use(plan.affected([1])), [1]);
  assert.deepEqual(use(plan.affected([])), []);
  const empty: IAutoMovieDependencyPlan = use(AutoMovieGeometryDependency.prepare([]));
  assert.deepEqual(use(empty.select([])), []);
  assert.deepEqual(refusal(empty.affected([0])).witness, [0]);
});

test("FIFO preserves the front of the ready queue even for backward-only edges", (): void => {
  // Slot 1 becomes ready while 2 and 4 are already waiting. Slot 1 must
  // not jump them. Repeated edges release their consumer only once.
  const rows: number[][] = [[], [0], [], [0, 0], [], [3, 1], [2]];
  const plan: IAutoMovieDependencyPlan = use(AutoMovieGeometryDependency.prepare(rows, "fifo"));
  assert.deepEqual(use(plan.select([4, 6, 5])), [0, 2, 4, 1, 3, 6, 5]);
  assert.deepEqual(use(plan.select([6, 3])), [0, 2, 3, 6]);
  assert.deepEqual(use(plan.affected([0, 2])), [0, 2, 1, 3, 6, 5]);
  assert.deepEqual(use(use(AutoMovieGeometryDependency.prepare(rows)).select([4, 6, 5])),
    [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(refusal(AutoMovieGeometryDependency.prepare([[2], [], [0]], "fifo")).witness,
    [0, 2, 0]);
});

test("admission collects independent references and cycles without activating getters", (): void => {
  const rows: number[][] = [[0], [], [1, 4], []];
  Object.defineProperty(rows, 3, {
    get(): never {
      throw new Error("Read beyond the first invalid operand.");
    },
  });
  const broken: ReturnType<typeof AutoMovieGeometryDependency.prepare> =
    AutoMovieGeometryDependency.prepare(rows);
  assert.ok(!broken.success);
  assert.deepEqual(broken.errors.map((e: IAutoMovieDependencyError): string => e.path), [
    "$input.prerequisites[2][1]", "$input.prerequisites[3]", "$input.prerequisites[0][0]",
  ]);
  const error: IAutoMovieDependencyError = refusal(broken);
  assert.equal(error.path, "$input.prerequisites[2][1]");
  assert.equal(error.cause, "reference");
  assert.deepEqual(error.witness, [2, 4]);
  const sparse: number[][] = new Array<number[]>(2);
  sparse[1] = [];
  assert.equal(refusal(AutoMovieGeometryDependency.prepare(sparse)).path, "$input.prerequisites[0]");
  const holes: number[] = new Array<number>(1);
  assert.deepEqual(refusal(AutoMovieGeometryDependency.prepare([holes])).witness, [0]);
  const plan: IAutoMovieDependencyPlan = use(AutoMovieGeometryDependency.prepare([[], [0]]));
  assert.equal(refusal(plan.select(holes)).path, "$input.roots[0]");
  assert.equal(refusal(plan.affected(holes)).path, "$input.changed[0]");
  for (const slot of [-1, 0.5, 2]) {
    const query: number[] = [1, slot, 0];
    Object.defineProperty(query, 2, {
      get(): never {
        throw new Error("Read beyond the first invalid root.");
      },
    });
    const roots: ReturnType<typeof plan.select> = plan.select(query);
    assert.ok(!roots.success);
    assert.deepEqual(refusal(roots).witness, [slot]);
    assert.deepEqual(roots.errors.map((e: IAutoMovieDependencyError): string => e.path),
      ["$input.roots[1]", "$input.roots[2]"]);
    const changed: ReturnType<typeof plan.affected> = plan.affected(query);
    assert.ok(!changed.success);
    assert.deepEqual(changed.errors.map((e: IAutoMovieDependencyError): string => e.path),
      ["$input.changed[1]", "$input.changed[2]"]);
  }
  assert.deepEqual(use(plan.select([1])), [0, 1]);
});

test("cycles in separate components survive malformed edges and a large declaration gap", (): void => {
  const rows: number[][] = new Array<number[]>(100000000);
  rows[0] = [1];
  rows[1] = [-1, 2, 3];
  rows[2] = [0, 1];
  rows[3] = [4];
  rows[4] = [0.5, 3];
  rows[99999999] = [99999999];
  let inspections = 0;
  const sparse = new Proxy(rows, {
    getOwnPropertyDescriptor(target, key) {
      if (key !== "length") ++inspections;
      return Reflect.getOwnPropertyDescriptor(target, key);
    },
  });
  const result: ReturnType<typeof AutoMovieGeometryDependency.prepare> =
    AutoMovieGeometryDependency.prepare(sparse);
  // Six declared rows and one probe at the start of the gap.
  assert.ok(inspections <= 7, `inspected ${inspections} row descriptors`);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e: IAutoMovieDependencyError): string => e.path), [
    "$input.prerequisites[1][0]",
    "$input.prerequisites[4][0]",
    "$input.prerequisites[5]",
    "$input.prerequisites[2][0]",
    "$input.prerequisites[4][1]",
    "$input.prerequisites[99999999][0]",
  ]);
  assert.deepEqual(result.errors.slice(3).map(
    (e: IAutoMovieDependencyError): readonly number[] => e.witness,
  ), [[0, 1, 2, 0], [3, 4, 3], [99999999, 99999999]]);
});

test("cycle paths exclude the blocked prefix and identify the closing operand", (): void => {
  const result: IAutoMovieDependencyError = refusal(
    AutoMovieGeometryDependency.prepare([[2], [], [3], [1, 4], [1, 2]]),
  );
  assert.equal(result.cause, "cycle");
  assert.equal(result.path, "$input.prerequisites[4][1]");
  assert.deepEqual(result.witness, [2, 3, 4, 2]);
  assert.deepEqual(refusal(AutoMovieGeometryDependency.prepare([[], [1]])).witness, [1, 1]);
});

test("every three-slot graph agrees with permutation and reachability oracles", (): void => {
  const orders: number[][] = [
    [0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0],
  ];
  const slots: number[] = [0, 1, 2];
  for (let mask: number = 0; mask < 512; ++mask) {
    const rows: number[][] = slots.map((i: number): number[] =>
      slots.filter((j: number): boolean => (mask & (1 << (3 * i + j))) !== 0),
    );
    const order: number[] | undefined = orders.find((candidate: number[]): boolean =>
      candidate.every((i: number, position: number): boolean =>
        rows[i]!.every((j: number): boolean => candidate.indexOf(j) < position),
      ),
    );
    const result: ReturnType<typeof AutoMovieGeometryDependency.prepare> =
      AutoMovieGeometryDependency.prepare(rows);
    if (order === undefined) {
      const path: readonly number[] = refusal(result).witness;
      assert.ok(path.length >= 2);
      assert.equal(path[0], path.at(-1));
      assert.equal(new Set(path).size, path.length - 1);
      for (let i: number = 1; i < path.length; ++i)
        assert.ok(rows[path[i - 1]!]!.includes(path[i]!));
      continue;
    }
    // A simple path in a three-slot graph has at most two edges.
    function reaches(i: number, j: number): boolean {
      return i === j || rows[i]!.includes(j) ||
        rows[i]!.some((middle: number): boolean => rows[middle]!.includes(j));
    }
    const plan: IAutoMovieDependencyPlan = use(result);
    for (let bits: number = 0; bits < 8; ++bits) {
      const roots: number[] = slots.filter((i: number): boolean => (bits & (1 << i)) !== 0);
      assert.deepEqual(use(plan.select(roots)),
        order.filter((i: number): boolean => roots.some((j: number): boolean => reaches(j, i))));
      assert.deepEqual(use(plan.affected(roots)),
        order.filter((i: number): boolean => roots.some((j: number): boolean => reaches(i, j))));
    }
  }
});

test("a deep repeated dependency chain and its cycle use bounded stack space", (): void => {
  const count: number = 20000;
  const rows: number[][] = Array.from({ length: count }, (_: unknown, i: number): number[] =>
    i + 1 === count ? [] : [i + 1, i + 1],
  );
  const plan: IAutoMovieDependencyPlan = use(AutoMovieGeometryDependency.prepare(rows));
  rows[count - 1]!.push(0);
  const selected: readonly number[] = use(plan.select([0]));
  assert.equal(selected.length, count);
  assert.ok(selected.every((slot: number, i: number): boolean => slot === count - i - 1));
  assert.deepEqual(use(plan.affected([1])), [1, 0]);
  const path: readonly number[] = refusal(AutoMovieGeometryDependency.prepare(rows)).witness;
  assert.equal(path.length, count + 1);
  assert.ok(path.every((slot: number, i: number): boolean => slot === i % count));
});

test("capture refuses non-plain class instances", (): void => {
  assert.throws(
    (): void => {
      AutoMovieGeometryDependency.capture(new Map([["a", 1]]));
    },
    TypeError,
  );
  assert.throws(
    (): void => {
      AutoMovieGeometryDependency.capture({ nested: new Date(0) });
    },
    TypeError,
  );
});

test("couple labels strongly connected components by their least slot across unrelated graphs", (): void => {
  assert.deepEqual(AutoMovieGeometryDependency.couple([]), []);
  assert.deepEqual(AutoMovieGeometryDependency.couple([[], [0], [0, 1]]), [0, 1, 2]);
  // Disjoint cycles {1, 3}, {2, 4, 5}, singleton 0 and self-loop 6.
  const graph: readonly (readonly number[])[] = [
    [],
    [3],
    [4, 0],
    [1, 1],
    [5],
    [2, 4],
    [6],
  ];
  assert.deepEqual(AutoMovieGeometryDependency.couple(graph), [0, 1, 2, 1, 2, 2, 6]);
  // A one-way bridge between two cycles keeps them separate.
  assert.deepEqual(
    AutoMovieGeometryDependency.couple([[1], [0], [3, 0], [2]]),
    [0, 0, 2, 2],
  );
  // Adding the return bridge merges all four into one component rooted at 0.
  assert.deepEqual(
    AutoMovieGeometryDependency.couple([[1, 2], [0], [3, 0], [2]]),
    [0, 0, 0, 0],
  );
});

test("group partitions slots into least-indexed connected components regardless of link order", (): void => {
  assert.deepEqual(AutoMovieGeometryDependency.group(0, []), []);
  assert.deepEqual(AutoMovieGeometryDependency.group(4, []), [0, 1, 2, 3]);
  const forward: readonly [number, number][] = [
    [4, 2],
    [2, 5],
    [1, 3],
    [3, 1],
    [5, 4],
  ];
  const reversed: readonly [number, number][] = [...forward]
    .reverse()
    .map(([a, b]: readonly [number, number]): [number, number] => [b, a]);
  assert.deepEqual(
    AutoMovieGeometryDependency.group(7, forward),
    [0, 1, 2, 1, 2, 2, 6],
  );
  assert.deepEqual(
    AutoMovieGeometryDependency.group(7, reversed),
    [0, 1, 2, 1, 2, 2, 6],
  );
});
