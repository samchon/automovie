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
): void {
  const length: number = shift.length;
  const diagonal: Float64Array = new Float64Array(length);
  const residual: Float64Array = new Float64Array(length);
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

/** Count indexed Float64Array element reads inside internal buffers. */
function countInternalReads(run: () => void): readonly number[] {
  const Base: Float64ArrayConstructor = globalThis.Float64Array;
  const counts: number[] = [];
  function wrap(target: Float64Array): Float64Array {
    const slot: number = counts.length;
    counts.push(0);
    return new Proxy(target, {
      get(obj: Float64Array, prop: string | symbol): unknown {
        if (typeof prop === "string") {
          const idx: number = Number(prop);
          if (Number.isInteger(idx) && idx >= 0 && idx < obj.length)
            counts[slot] = counts[slot]! + 1;
        }
        const value: unknown = Reflect.get(obj, prop, obj);
        return typeof value === "function" ? value.bind(obj) : value;
      },
    });
  }
  const Instrumented: Float64ArrayConstructor = new Proxy(Base, {
    construct(target, args): Float64Array {
      return wrap(Reflect.construct(target, args) as Float64Array);
    },
    get(target, prop): unknown {
      const value: unknown = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  globalThis.Float64Array = Instrumented;
  try {
    run();
  } finally {
    globalThis.Float64Array = Base;
  }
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

    // Already-solved input: zero shift writes and 2*length fewer residual reads
    // (1 from initial rhs reuse + 1 eliminated initial check sweep) and 1*length
    // fewer diagonal reads than the unfused reference.
    const solvedTrace = traceShift(relaxHumanSkinShift, data, solved);
    assert.equal(solvedTrace.writes.length, 0);
    // Internal buffers allocated in order: [0] diagonal, [1] residual, [2] step, [3] image.
    const solvedInputA: Float64Array = Float64Array.from(solved);
    const solvedInputB: Float64Array = Float64Array.from(solved);
    const solvedFused = countInternalReads((): void =>
      relaxHumanSkinShift(data, solvedInputA),
    );
    const solvedRef = countInternalReads((): void =>
      referenceRelaxHumanSkinShift(data, solvedInputB),
    );
    assert.equal(solvedRef[1]! - solvedFused[1]!, 2 * length, "already-solved residual reads");
    assert.equal(solvedRef[0]! - solvedFused[0]!, length, "already-solved diagonal reads");

    // Active solve of k iterations: saves (k + 2) residual sweeps (initial rhs
    // reuse + initial check + each turn's fused check) and 1 diagonal sweep.
    const activeTrace = traceShift(relaxHumanSkinShift, data, new Float64Array(length));
    const turns: number = activeTrace.writes.length / length;
    assert.ok(turns > 0);
    const activeInputA: Float64Array = new Float64Array(length);
    const activeInputB: Float64Array = new Float64Array(length);
    const activeFused = countInternalReads((): void =>
      relaxHumanSkinShift(data, activeInputA),
    );
    const activeRef = countInternalReads((): void =>
      referenceRelaxHumanSkinShift(data, activeInputB),
    );
    assert.equal(
      activeRef[1]! - activeFused[1]!,
      (turns + 2) * length,
      `expected ${(turns + 2) * length} fewer residual reads over ${turns} turns`,
    );
    assert.equal(
      activeRef[0]! - activeFused[0]!,
      length,
      `expected ${length} fewer diagonal reads (initial fused first+size)`,
    );
  });
});
