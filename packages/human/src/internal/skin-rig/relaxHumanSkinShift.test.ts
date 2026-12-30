import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanSkinSprings } from "./IHumanSkinSprings";
import { prepareHumanSkinEdges } from "./prepareHumanSkinEdges";
import { relaxHumanSkinShift } from "./relaxHumanSkinShift";

/** Springs from rows of a start, an end, a weight and a wanted change along X. */
function springs(rows: readonly (readonly [from: number, to: number, weight: number, want: number])[]): IHumanSkinSprings {
  return {
    from: Int32Array.from(rows, ([from]): number => from),
    to: Int32Array.from(rows, ([, to]): number => to),
    weight: Float64Array.from(rows, ([, , weight]): number => weight),
    want: Float64Array.from(rows.flatMap(([, , , want]): number[] => [want, 0, 0])),
  };
}

/** Springs with explicit 3D wanted edge changes. */
function springs3(
  rows: readonly (readonly [
    from: number,
    to: number,
    weight: number,
    wx: number,
    wy: number,
    wz: number,
  ])[],
): IHumanSkinSprings {
  return {
    from: Int32Array.from(rows, ([from]): number => from),
    to: Int32Array.from(rows, ([, to]): number => to),
    weight: Float64Array.from(rows, ([, , weight]): number => weight),
    want: Float64Array.from(
      rows.flatMap(([, , , wx, wy, wz]): number[] => [wx, wy, wz]),
    ),
  };
}

/** Unfused reference recurrence used to guard bit-exact iterate and stop parity. */
function referenceRelaxHumanSkinShift(
  { from, to, weight, want }: IHumanSkinSprings,
  shift: Float64Array,
  { diagonal, residual }: Pick<ReturnType<typeof prepareHumanSkinEdges>, "diagonal" | "residual"> = {
    diagonal: new Float64Array(shift.length), residual: new Float64Array(shift.length),
  },
): void {
  const length: number = shift.length;
  const step: Float64Array = new Float64Array(length);
  const image: Float64Array = new Float64Array(length);
  const edges: Map<number, number> = new Map();
  const ends: number[] = [];
  const pulls: number[] = [];
  for (let s: number = 0; s < from.length; ++s) {
    const low: number = Math.min(from[s]!, to[s]!);
    const high: number = Math.max(from[s]!, to[s]!);
    if (low < 0) continue;
    const key: number = low * length + high;
    const known: number | undefined = edges.get(key);
    if (known !== undefined) {
      pulls[known]! += weight[s]!;
      continue;
    }
    edges.set(key, pulls.length);
    pulls.push(weight[s]!);
    ends.push(3 * low, 3 * high);
  }
  const pairs: Int32Array = Int32Array.from(ends);
  const strengths: Float64Array = Float64Array.from(pulls);
  function apply(x: Float64Array, out: Float64Array): void {
    for (let i: number = 0; i < length; ++i) out[i] = diagonal[i]! * x[i]!;
    for (let s: number = 0; s < strengths.length; ++s) {
      const a: number = pairs[2 * s]!;
      const b: number = pairs[2 * s + 1]!;
      const w: number = strengths[s]!;
      out[a]! -= w * x[b]!;
      out[a + 1]! -= w * x[b + 1]!;
      out[a + 2]! -= w * x[b + 2]!;
      out[b]! -= w * x[a]!;
      out[b + 1]! -= w * x[a + 1]!;
      out[b + 2]! -= w * x[a + 2]!;
    }
  }
  let first: number = 0;
  for (let s: number = 0; s < from.length; ++s)
    for (let axis: number = 0; axis < 3; ++axis) {
      const pull: number = weight[s]! * want[3 * s + axis]!;
      for (const [v, sign] of [
        [from[s]!, 1],
        [to[s]!, -1],
      ] as const) {
        if (v < 0) continue;
        diagonal[3 * v + axis]! += weight[s]!;
        residual[3 * v + axis]! += sign * pull;
      }
    }
  apply(shift, image);
  for (let i: number = 0; i < length; ++i) {
    const r0: number = residual[i]!;
    first += (r0 * r0) / diagonal[i]!;
    residual[i]! -= image[i]!;
  }
  let last: number = Infinity;
  for (let turn: number = 0; turn < 1000; ++turn) {
    let size: number = 0;
    for (let i: number = 0; i < length; ++i) {
      const r: number = residual[i]!;
      size += (r * r) / diagonal[i]!;
    }
    if (size <= 1e-4 * first) return;
    for (let i: number = 0; i < length; ++i)
      step[i] = residual[i]! / diagonal[i]! + (size / last) * step[i]!;
    apply(step, image);
    let along: number = 0;
    for (let i: number = 0; i < length; ++i) along += step[i]! * image[i]!;
    for (let i: number = 0; i < length; ++i) {
      shift[i]! += (size / along) * step[i]!;
      residual[i]! -= (size / along) * image[i]!;
    }
    last = size;
  }
}

/** Record every shift iterate written through a Proxy on `shift`. */
function traceShift(
  run: (data: IHumanSkinSprings, shift: Float64Array) => void,
  data: IHumanSkinSprings,
  initial: Float64Array,
): {
  readonly final: Float64Array;
  readonly writes: readonly (readonly [index: number, value: number])[];
} {
  const backing: Float64Array = Float64Array.from(initial);
  const writes: [number, number][] = [];
  const proxy: Float64Array = new Proxy(backing, {
    get(target: Float64Array, prop: string | symbol): unknown {
      const value: unknown = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
    set(target: Float64Array, prop: string | symbol, value: unknown): boolean {
      if (typeof prop === "string") {
        const idx: number = Number(prop);
        if (Number.isInteger(idx) && idx >= 0 && idx < target.length)
          writes.push([idx, Number(value)]);
      }
      return Reflect.set(target, prop, value, target);
    },
  });
  run(data, proxy);
  return { final: backing, writes };
}

/** Observe this patch alone, independently of buffer allocation order. */
function countReads(
  run: typeof relaxHumanSkinShift,
  data: IHumanSkinSprings,
  initial: Float64Array,
): { diagonal: number; residual: number } {
  const counts = { diagonal: 0, residual: 0 };
  const edges = prepareHumanSkinEdges(data, initial.length);
  for (const key of ["diagonal", "residual"] as const)
    edges[key] = new Proxy(edges[key], {
      get(target, prop) {
        if (typeof prop === "string" && Number.isInteger(Number(prop))) ++counts[key];
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  run(data, initial.slice(), edges);
  return counts;
}

describe("relaxHumanSkinShift", (): void => {
  test("pairs shared edges once while each round refreshes weights and pulls", (): void => {
    const data: IHumanSkinSprings = springs([[-1, 0, 1, 1], [0, 1, 2, 0], [1, 0, 3, 0], [1, -1, 2, 0]]);
    let reads: number = 0;
    const counted: IHumanSkinSprings = {
      ...data,
      from: new Proxy(data.from, {
        get(target, key) {
          if (key === "0") ++reads;
          return Reflect.get(target, key, target);
        },
      }),
    };
    const shift: Float64Array = new Float64Array(6);
    const edges = prepareHumanSkinEdges(counted, shift.length);
    assert.equal(edges.pairs.length, 2);
    for (const weight of [2, 60, 2]) {
      data.weight[1] = weight;
      data.want[3] = weight / 100;
      const expected: Float64Array = shift.slice();
      referenceRelaxHumanSkinShift(data, expected);
      relaxHumanSkinShift(counted, shift, edges);
      assert.deepEqual(shift, expected);
    }
    assert.equal(reads, 1 + 3);
  });

  test("colliding springs keep the first order of undirected pairs across the end of the table", () => {
    // The three endpoint sums coincide. All start at the last slot.
    const data = springs([
      [0, 5, 1, 0], [4, 1, 1, 0], [2, 3, 1, 0], [1, -1, 1, 0],
      [3, 2, 1, 0], [5, 0, 1, 0], [1, 4, 1, 0], [0, 5, 1, 0],
    ]);
    const edges = prepareHumanSkinEdges(data, 18);
    assert.deepEqual([...edges.pairs], [0, 15, 3, 12, 6, 9]);
    assert.deepEqual([...edges.slots], [0, 1, 2, -1, 2, 0, 1, 0]);
    assert.equal(edges.strengths.length, 3);
  });

  test("shares a wanted change between two springs by their weights", (): void => {
    const shift: Float64Array = new Float64Array(3);
    relaxHumanSkinShift(springs([[-1, 0, 1, 1], [0, -1, 3, 0]]), shift);
    assert.ok(Math.abs(shift[0]! + 0.25) < 1e-9, `${shift[0]}`);
    assert.deepEqual([shift[1], shift[2]], [0, 0]);
  });

  test("runs evenly from a moved end to a still one, also over an edge that two triangles share", (): void => {
    const shift: Float64Array = new Float64Array(12);
    relaxHumanSkinShift(springs([
      [-1, 0, 30, 1], [0, 1, 0.5, 0], [1, 0, 0.5, 0], [1, 2, 1, 0], [2, 3, 1, 0], [3, -1, 1, 0],
    ]), shift);
    // One pull runs through the whole row, a stiff spring and four of weight one.
    const pull: number = 1 / (1 / 30 + 4);
    for (let v: number = 0; v < 4; ++v)
      assert.ok(Math.abs(shift[3 * v]! + pull * (4 - v)) < 1e-9, `vertex ${v} moves ${shift[3 * v]}`);
  });

  test("matches the unfused recurrence bit-for-bit on every iterate and termination", (): void => {
    const chain: IHumanSkinSprings = springs3([
      [-1, 0, 30, 0.004, -0.002, 0.001],
      [0, 1, 0.5, 0.0003, 0, -0.0001],
      [1, 0, 0.5, -0.0001, 0.0002, 0],
      [1, 2, 1.3, 0, -0.0004, 0.0002],
      [2, 3, 0.8, 0.0001, 0, 0],
      [3, 4, 1.1, 0, 0, -0.0002],
      [4, -1, 2.5, 0, 0, 0],
    ]);
    const exactSolved: Float64Array = new Float64Array(15);
    referenceRelaxHumanSkinShift(chain, exactSolved);
    // Construct a near-threshold initial guess right around the 1e-4 stop boundary.
    const nearThreshold: Float64Array = Float64Array.from(
      exactSolved,
      (v: number, i: number): number => v * (1 - 0.0102 + (i % 3) * 0.0001),
    );
    const signedZeroData: IHumanSkinSprings = springs3([
      [-1, 0, 1, -0, 0, -0],
      [0, 1, 2, 0, -0, 0],
      [1, -1, 3, -0, -0, -0],
    ]);
    const cases: readonly {
      readonly name: string;
      readonly data: IHumanSkinSprings;
      readonly initial: Float64Array;
    }[] = [
      {
        name: "zero load",
        data: springs([[-1, 0, 1, 0], [0, 1, 1, 0], [1, -1, 1, 0]]),
        initial: new Float64Array(6),
      },
      {
        name: "already solved",
        data: chain,
        initial: exactSolved,
      },
      {
        name: "initial nonzero with duplicate/reversed edges and pins",
        data: chain,
        initial: Float64Array.from(
          { length: 15 },
          (_: unknown, i: number): number => (i % 2 === 0 ? 0.0007 : -0.0003) * (i + 1),
        ),
      },
      {
        name: "near-threshold load",
        data: chain,
        initial: nearThreshold,
      },
      {
        name: "signed zeros",
        data: signedZeroData,
        initial: Float64Array.from([-0, 0, -0, 0, -0, -0]),
      },
      {
        name: "r^2/d sensitivity (r=0.1, d=3)",
        data: springs3([
          [-1, 0, 1, -0.1, 0.1, -0.1],
          [0, -1, 2, 0, 0, 0],
        ]),
        initial: new Float64Array(3),
      },
    ];
    for (const { name, data, initial } of cases) {
      const actual = traceShift(relaxHumanSkinShift, data, initial);
      const expected = traceShift(referenceRelaxHumanSkinShift, data, initial);
      assert.equal(actual.writes.length, expected.writes.length, `${name}: iterate count mismatch`);
      for (let i: number = 0; i < expected.writes.length; ++i) {
        assert.equal(actual.writes[i]![0], expected.writes[i]![0], `${name}: write index ${i}`);
        assert.ok(
          Object.is(actual.writes[i]![1], expected.writes[i]![1]),
          `${name}: write ${i} differed (${actual.writes[i]![1]} vs ${expected.writes[i]![1]})`,
        );
      }
      for (let i: number = 0; i < expected.final.length; ++i)
        assert.ok(
          Object.is(actual.final[i], expected.final[i]),
          `${name}: final[${i}] differed (${actual.final[i]} vs ${expected.final[i]})`,
        );
    }
  });

  test("eliminates the redundant residual sweep per check with zero work on an already-solved input", (): void => {
    const data: IHumanSkinSprings = springs3([
      [-1, 0, 30, 0.004, -0.002, 0.001],
      [0, 1, 0.5, 0, 0, 0],
      [1, 0, 0.5, 0, 0, 0],
      [1, 2, 1, 0, 0, 0],
      [2, 3, 1, 0, 0, 0],
      [3, -1, 1, 0, 0, 0],
    ]);
    const length: number = 12;
    const solved: Float64Array = new Float64Array(length);
    referenceRelaxHumanSkinShift(data, solved);

    // Of ten moving spring ends only one has a nonzero load. Each of the
    // other nine saves a read of all three residual components. Every end
    // updates one common diagonal instead of three component diagonals.
    const unloaded = 9 * 3;
    const diagonalUpdates = 10 * 2;
    // The initial apply and fused residual read one diagonal per vertex.
    // The reference applies, scales the load and checks the residual separately.
    const initialDiagonal = diagonalUpdates + 3 * length - 2 * (length / 3);
    const solvedTrace = traceShift(relaxHumanSkinShift, data, solved);
    assert.equal(solvedTrace.writes.length, 0);
    const solvedFused = countReads(relaxHumanSkinShift, data, solved);
    const solvedRef = countReads(referenceRelaxHumanSkinShift, data, solved);
    assert.equal(solvedRef.residual - solvedFused.residual, unloaded + 2 * length, "already-solved residual reads");
    assert.equal(solvedRef.diagonal - solvedFused.diagonal, initialDiagonal, "already-solved diagonal reads");

    // Every further turn saves a residual sweep. Step, apply and the
    // residual check each save two diagonal reads per vertex.
    const activeTrace = traceShift(relaxHumanSkinShift, data, new Float64Array(length));
    const turns: number = activeTrace.writes.length / length;
    assert.ok(turns > 0);
    const initial: Float64Array = new Float64Array(length);
    const activeFused = countReads(relaxHumanSkinShift, data, initial);
    const activeRef = countReads(referenceRelaxHumanSkinShift, data, initial);
    assert.equal(
      activeRef.residual - activeFused.residual,
      unloaded + (turns + 2) * length,
      "active residual reads",
    );
    assert.equal(
      activeRef.diagonal - activeFused.diagonal,
      initialDiagonal + turns * 2 * length,
      "active diagonal reads",
    );
  });
});
