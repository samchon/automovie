import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { leastRows } from "./leastRows";
import { solveUnknowns } from "./solveUnknowns";

type Values = ReadonlyMap<string, number>;

/** Solves rows written as functions of the measures they name. */
function solve(
  ranges: Readonly<Record<string, readonly [min: number, max: number, start: number]>>,
  rows: readonly (readonly [reads: readonly string[], row: (at: (id: string) => number) => readonly number[]])[],
): ReturnType<typeof solveUnknowns> {
  return solveUnknowns(
    Object.entries(ranges).map(([id, [min, max, start]]) => ({ id, min, max, start })),
    rows.length,
    (i, values: Values) => ({
      reads: new Set(rows[i]![0]),
      rows: rows[i]![1]((id) => values.get(id)!),
    }),
  );
}

test("a measure alone takes the root nearest to its start and names the other", (): void => {
  const { values, open, others } = solve({ x: [-3, 3, 1] }, [[["x"], (at) => [at("x") ** 2 - 2]]]);
  assert.ok(nclose(values.get("x")!, Math.SQRT2, 1e-12));
  assert.deepEqual(open, []);
  assert.equal(others.length, 1);
  assert.ok(nclose(others[0]!.values[0]!, -Math.SQRT2, 1e-12));
});

test("a row that changes evenly with its measure is read at five places and once for what it ties", (): void => {
  let reads: number = 0;
  const row = (far: number) => (at: (id: string) => number): readonly number[] => {
    ++reads;
    return [0.375 * at("x") - far];
  };
  const { values, open, others } = solve({ x: [0, 4, 1] }, [[["x"], row(1.125)]]);
  assert.ok(nclose(values.get("x")!, 3, 1e-14));
  assert.deepEqual([open, others], [[], []]);
  assert.ok(reads <= 6, `${reads} readings`);
});

test("a wave about its middle is not taken for a straight row, and all its roots are told", (): void => {
  // It is 0 at -2, 0 and 2, and stands on the chord of its ends at the start, which is its middle.
  const { values, others } = solve({ x: [-3, 3, 0] }, [[["x"], (at) => [at("x") * (at("x") ** 2 - 4)]]]);
  assert.equal(values.get("x"), 0);
  assert.deepEqual(others.map(({ values: all }) => all.map(Math.round).sort((a, b) => a - b)), [[-2, 2]]);
});

test("measures tied by two rows are found together, and a third row that agrees changes nothing", (): void => {
  const { values, open } = solve({ x: [0, 4, 1], y: [0, 4, 2] }, [
    [["x", "y"], (at) => [at("x") ** 2 + at("y") ** 2 - 5]],
    [["x", "y"], (at) => [at("x") - at("y") + 1]],
    [["x", "y"], (at) => [2 * at("x") - 2 * at("y") + 2]],
  ]);
  assert.ok(nclose(values.get("x")!, 1, 1e-9));
  assert.ok(nclose(values.get("y")!, 2, 1e-9));
  assert.deepEqual(open, []);
});

test("a measure that no row decides stays at its start and is named", (): void => {
  const { values, open } = solve({ x: [0, 1, 0.25], y: [0, 4, 1], z: [0, 4, 1], w: [0, 1, 0.5] }, [
    [["y", "z", "w"], (at) => [at("y") + at("z") - 3, at("w") - 0.75]],
  ]);
  assert.equal(values.get("x"), 0.25);
  assert.deepEqual([...open].sort(), ["x", "y", "z"]);
  assert.ok(nclose(values.get("y")!, 1.5, 1e-6));
  assert.ok(nclose(values.get("y")! + values.get("z")!, 3, 1e-9));
});

test("where rows contradict one another the first ones are held", (): void => {
  const { values } = solve({ x: [0, 4, 1], y: [0, 4, 1] }, [
    [["x"], (at) => [at("x") - 1]],
    [["x", "y"], (at) => [at("x") + at("y") - 3]],
    [["y"], (at) => [at("y") - 3]],
  ]);
  assert.ok(nclose(values.get("x")!, 1, 1e-9));
  assert.ok(nclose(values.get("y")!, 2, 1e-9));
});

test("leastRows stops early once all residuals fall within the requested tolerance", (): void => {
  let evals: number = 0;
  const at = leastRows(
    ([x]) => {
      ++evals;
      return [x! * x! - 0.25];
    },
    [0.2],
    1e-4,
  );
  assert.ok(Math.abs(at[0]! * at[0]! - 0.25) <= 1e-4);
  assert.ok(evals < 25, `expected early exit, got ${evals} evaluations`);
});

test("groups many independent unknowns in linear time without quadratic scanning", (): void => {
  const count: number = 32;
  let idReads: number = 0;
  const unknowns = Array.from({ length: count }, (_, i) => {
    const name: string = `u_${i}`;
    return {
      get id(): string {
        ++idReads;
        return name;
      },
      min: 0,
      max: 4,
      start: 1,
    };
  });
  const result = solveUnknowns(unknowns, count, (i, vals) => {
    const name: string = `u_${i}`;
    return {
      reads: new Set([name]),
      rows: [vals.get(name)! - 2],
    };
  });
  assert.equal(result.open.length, 0);
  assert.ok(nclose(result.values.get("u_0")!, 2, 1e-12));
  // Old groups() scanned [...left] for every equation of every member (> 500 id reads);
  // inverted adjacency reads unknown.id linearly (<= 160 reads).
  assert.ok(idReads <= 5 * count, `expected <= ${5 * count} unknown.id reads, got ${idReads}`);
});

test("scales evaluations, identifier reads and actual dependency reads linearly at N and 2N", (): void => {
  const measure = (count: number, sparse: boolean): {
    idReads: number; evaluations: number; dependencyReads: number;
  } => {
    let idReads: number = 0;
    let evaluations: number = 0;
    let dependencyReads: number = 0;
    const tracked = (names: readonly string[]): ReadonlySet<string> => {
      const set = new Set(names);
      const countIterator = <T,>(inner: Iterator<T>): IterableIterator<T> => {
        const iterator: IterableIterator<T> = {
          next(): IteratorResult<T> {
            const step = inner.next();
            if (!step.done) ++dependencyReads;
            return step;
          },
          [Symbol.iterator](): IterableIterator<T> { return iterator; },
        };
        return iterator;
      };
      const owner: ReadonlySet<string> = {
        [Symbol.iterator](): IterableIterator<string> {
          return countIterator(set[Symbol.iterator]());
        },
        get size(): number {
          ++dependencyReads;
          return set.size;
        },
        has(value: string): boolean {
          ++dependencyReads;
          return set.has(value);
        },
        forEach(callback: (value: string, key: string, setOwner: ReadonlySet<string>) => void): void {
          for (const value of set) {
            ++dependencyReads;
            callback(value, value, owner);
          }
        },
        entries(): IterableIterator<[string, string]> {
          return countIterator(set.entries());
        },
        keys(): IterableIterator<string> {
          return countIterator(set.keys());
        },
        values(): IterableIterator<string> {
          return countIterator(set.values());
        },
      };
      return owner;
    };
    const unknowns = Array.from({ length: count }, (_, i) => {
      const name: string = `u_${i}`;
      return {
        get id(): string {
          ++idReads;
          return name;
        },
        min: 0,
        max: 4,
        start: 1,
      };
    });
    const result = solveUnknowns(unknowns, count, (i, vals) => {
      ++evaluations;
      const name: string = `u_${i}`;
      if (sparse) return { reads: tracked([name]), rows: [vals.get(name)! - 2] };
      const next: string = `u_${(i + 1) % count}`;
      return { reads: tracked([name, next]), rows: [vals.get(name)! + 0.5 * vals.get(next)! - 3] };
    });
    assert.deepEqual(result.open, []);
    for (let i = 0; i < count; ++i)
      assert.ok(nclose(result.values.get(`u_${i}`)!, 2, 1e-9), `${sparse ? "sparse" : "dense"} u_${i}`);
    return { idReads, evaluations, dependencyReads };
  };
  const ringDependencyReads: number[] = [];
  for (const sparse of [true, false]) {
    const small = measure(8, sparse);
    const large = measure(16, sparse);
    if (!sparse) ringDependencyReads.push(small.dependencyReads, large.dependencyReads);
    // One identifier read per unknown declaration.
    assert.equal(small.idReads, 8);
    assert.equal(large.idReads, 16);
    if (sparse) {
      // Derived per independent equation: 1 discovery + 1 start + 4 bracketed root evaluations = 6.
      assert.equal(small.evaluations, 6 * 8);
      assert.equal(large.evaluations, 6 * 16);
      // Actual dependency-set iteration: discovery reads each row once; independent rows never
      // enter the multi-member partial snapshot, so each dependency is read exactly once.
      assert.equal(small.dependencyReads, 8);
      assert.equal(large.dependencyReads, 16);
    } else {
      // Observed per-equation evaluation counts for this two-dependency ring are 27 (N=8)
      // and 28 (N=16); these are recorded observations, not proven phase bounds. The caps
      // are 27*N for N=8 and 28*N for N=16, with linear-growth regression checked below.
      assert.ok(small.evaluations <= 27 * 8, `small dense evaluations ${small.evaluations}`);
      assert.ok(large.evaluations <= 28 * 16, `large dense evaluations ${large.evaluations}`);
      assert.ok(large.evaluations <= 2 * (28 / 27) * small.evaluations,
        `dense growth ${small.evaluations} -> ${large.evaluations}`);
      // Actual dependency reads: each evaluation's two-name dependency set is traversed
      // exactly once (discovery or partial snapshot); no repeated traversal is hidden.
      assert.equal(small.dependencyReads, 2 * small.evaluations);
      assert.equal(large.dependencyReads, 2 * large.evaluations);
    }
  }

  // High-dependency comparison: genuinely coupled equations reading every unknown with the
  // known solution u_i = 2. Actual dependency reads must exceed the two-dependency ring and
  // stay bounded by one traversal of each row's declared names per evaluation.
  for (const [caseIndex, count] of [8, 16].entries()) {
    let idReads: number = 0;
    let evaluations: number = 0;
    let dependencyReads: number = 0;
    const names: string[] = Array.from({ length: count }, (_, i) => `u_${i}`);
    const tracked = (all: readonly string[]): ReadonlySet<string> => {
      const set = new Set(all);
      const iterator = <T,>(inner: Iterator<T>): IterableIterator<T> => {
        const own: IterableIterator<T> = {
          next(): IteratorResult<T> {
            const step = inner.next();
            if (!step.done) ++dependencyReads;
            return step;
          },
          [Symbol.iterator](): IterableIterator<T> { return own; },
        };
        return own;
      };
      const owner: ReadonlySet<string> = {
        [Symbol.iterator](): IterableIterator<string> { return iterator(set[Symbol.iterator]()); },
        get size(): number { ++dependencyReads; return set.size; },
        has(value: string): boolean { ++dependencyReads; return set.has(value); },
        forEach(callback: (value: string, key: string, setOwner: ReadonlySet<string>) => void): void {
          for (const value of set) { ++dependencyReads; callback(value, value, owner); }
        },
        entries(): IterableIterator<[string, string]> { return iterator(set.entries()); },
        keys(): IterableIterator<string> { return iterator(set.keys()); },
        values(): IterableIterator<string> { return iterator(set.values()); },
      };
      return owner;
    };
    const unknowns = names.map((name) => ({
      get id(): string { ++idReads; return name; },
      min: 0, max: 4, start: 1,
    }));
    const rhs: number = 2 + 0.5 * (count - 1);
    const result = solveUnknowns(unknowns, count, (i, vals) => {
      ++evaluations;
      let sum: number = 0;
      for (const name of names) sum += vals.get(name)!;
      return { reads: tracked(names), rows: [vals.get(`u_${i}`)! + 0.25 * (sum - vals.get(`u_${i}`)!) - rhs] };
    });
    assert.deepEqual(result.open, []);
    for (const name of names) assert.ok(nclose(result.values.get(name)!, 2, 1e-9), `${name} at N=${count}`);
    assert.ok(dependencyReads > ringDependencyReads[caseIndex]!,
      `high-dependency reads ${dependencyReads} vs ring ${ringDependencyReads[caseIndex]}`);
    assert.ok(dependencyReads >= count * count, `high-dependency reads ${dependencyReads} < ${count * count}`);
    assert.ok(dependencyReads <= count * evaluations,
      `redundant dependency traversal ${dependencyReads} > ${count * evaluations}`);
  }

  // Reference calculation on the same equations: damped fixed-point sweeps evaluate the
  // actual residuals and converge to the same solution with more evaluations than the
  // solver's derived bounds. (No write is counted as a read.)
  for (const sparse of [true, false]) {
    for (const count of [8, 16]) {
      const values = new Array<number>(count).fill(1);
      let evaluations: number = 0;
      const sweeps: number = sparse ? 12 : 60;
      for (let sweep = 0; sweep < sweeps; ++sweep) {
        for (let i = 0; i < count; ++i) {
          const next = values[(i + 1) % count]!;
          ++evaluations;
          const residual = sparse ? values[i]! - 2 : values[i]! + 0.5 * next - 3;
          values[i] = Math.max(0, Math.min(4, values[i]! - residual));
        }
      }
      for (const value of values) assert.ok(nclose(value, 2, 1e-9), `reference ${sparse ? "sparse" : "dense"} ${value}`);
      const solverBound: number = (sparse ? 6 : 28) * count;
      assert.ok(evaluations > solverBound, `reference evaluations ${evaluations} vs solver bound ${solverBound}`);
    }
  }
});

test("solveUnknowns stops without damped iterations when coupled interior start already meets placement accuracy", (): void => {
  const eps: number = 1 / 4_294_967_296; // 2^-32 ≈ 2.328e-10 <= PLACEMENT_ACCURACY (1e-9)
  let eqReads: number = 0;
  const result = solveUnknowns(
    [
      { id: "x", min: 0, max: 1, start: 0.5 },
      { id: "y", min: 0, max: 1, start: 0.5 },
    ],
    2,
    (i, vals) => {
      ++eqReads;
      const x: number = vals.get("x")!;
      const y: number = vals.get("y")!;
      return {
        reads: new Set(["x", "y"]),
        rows: i === 0 ? [x + y - (1 + eps)] : [x - y],
      };
    },
  );
  const rx: number = result.values.get("x")!;
  const ry: number = result.values.get("y")!;
  assert.ok(Math.abs(rx + ry - (1 + eps)) <= 1e-9);
  assert.ok(Math.abs(rx - ry) <= 1e-9);
  assert.deepEqual(result.open, []);
  // 2 group discovery + 2 initial leastRows check + 8 final rowSpace slope reads = 12 total (0 LM slope/trial rounds).
  // Pre-fix 1e-15 rowTolerance forced >= 22 reads (extra LM slope reads, trial, and duplicate rowsAt(at)).
  assert.ok(eqReads <= 12, `expected <= 12 equation reads on already-admitted start, got ${eqReads}`);

  // Positive control: starting away from the root still iterates and converges within 1e-9.
  let farReads: number = 0;
  const far = solveUnknowns(
    [
      { id: "x", min: 0, max: 1, start: 0.2 },
      { id: "y", min: 0, max: 1, start: 0.8 },
    ],
    2,
    (i, vals) => {
      ++farReads;
      const x: number = vals.get("x")!;
      const y: number = vals.get("y")!;
      return {
        reads: new Set(["x", "y"]),
        rows: i === 0 ? [x + y - (1 + eps)] : [x - y],
      };
    },
  );
  assert.ok(Math.abs(far.values.get("x")! + far.values.get("y")! - (1 + eps)) <= 1e-9);
  assert.ok(Math.abs(far.values.get("x")! - far.values.get("y")!) <= 1e-9);
  assert.deepEqual(far.open, []);
  assert.ok(farReads > eqReads, `expected far-start positive control (${farReads}) > admitted start (${eqReads})`);
});

test("escapes zero-gradient symmetric stationary starts instead of declaring impossibility (#8181)", (): void => {
  const { values, open } = solve({ x: [0, 1, 0.5], y: [0, 1, 0.5] }, [
    [["x", "y"], (at) => [(at("x") - 0.5) * (at("x") - 0.5) + (at("y") - 0.5) * (at("y") - 0.5) - 1 / 16]],
    [["y"], (at) => [at("y") - 0.5]],
  ]);
  const x: number = values.get("x")!;
  const y: number = values.get("y")!;
  assert.ok(Math.abs((x - 0.5) * (x - 0.5) + (y - 0.5) * (y - 0.5) - 1 / 16) <= 1e-9);
  assert.ok(Math.abs(y - 0.5) <= 1e-9);
  assert.ok(Math.abs(x - 0.25) <= 1e-9 || Math.abs(x - 0.75) <= 1e-9);
  assert.deepEqual(open, []);
});
