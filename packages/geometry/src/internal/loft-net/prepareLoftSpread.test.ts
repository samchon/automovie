import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { readLoftSolid } from "../loft-solid/readLoftSolid";
import { prepareLoftSpread } from "./prepareLoftSpread";

/** Vertices along each side of a flat square net with edges of 1. */
const SIDE: number = 21;
const COUNT: number = SIDE * SIDE;
const at = (x: number, z: number): number => x * SIDE + z;
const MIDDLE: number = (SIDE - 1) / 2;

/** Both faces of the square, as a closed mesh has them. */
const INDICES: Uint32Array = Uint32Array.from(Array.from({ length: (SIDE - 1) * (SIDE - 1) }, (_, i) => {
  const [x, z]: [number, number] = [Math.floor(i / (SIDE - 1)), i % (SIDE - 1)];
  const [a, b, c, d] = [at(x, z), at(x + 1, z), at(x + 1, z + 1), at(x, z + 1)];
  return [a, b, c, a, c, d, c, b, a, d, c, a];
}).flat());

/** Shifts along the owner that these vertices of the net end up with, where some wish for one, and some leave that way free. */
const spread = (...request: Parameters<typeof answer>): number[] => answer(...request).shifts;

/** Those shifts, and a vertex of every face that stays pressed. */
function answer(
  wished: Readonly<Record<number, readonly [shift: number, weight: number]>>, owners: Int32Array = new Int32Array(COUNT), free: readonly number[] = [],
  observe?: Parameters<typeof prepareLoftSpread>[0]["observe"], start: Float64Array | null = null,
): { shifts: number[]; pressed: readonly number[] } {
  const wishes: Float64Array = new Float64Array(2 * COUNT);
  const weights: Float64Array = new Float64Array(COUNT);
  for (const [id, [shift, weight]] of Object.entries(wished)) {
    wishes[2 * Number(id)] = shift;
    weights[Number(id)] = weight;
  }
  const { shifts, pressed } = prepareLoftSpread({
    ...(observe && { observe }), indices: INDICES, owners, count: COUNT, girths: new Float64Array(COUNT).fill(1),
    ways: Float64Array.from({ length: 6 * COUNT }, (_, i) => [1, 0, 0, 0, 0, 1][i % 6]!),
    positions: Float64Array.from({ length: 3 * COUNT }, (_, i) => [Math.floor(i / 3 / SIDE), 0, Math.floor(i / 3) % SIDE][i % 3]!),
  })({
    wishes, weights, least: 1e-3, start,
    holds: Float64Array.from({ length: 3 * COUNT }, (_, i) => [free.includes(Math.floor(i / 3)) ? 0 : 1, 0, 1][i % 3]!),
  });
  for (let i: number = 0; i < shifts.length; ++i) if (i % 2) assert.equal(shifts[i], 0);
  return { shifts: Array.from({ length: COUNT }, (_, id) => shifts[2 * id]!), pressed };
}

/** Least size of a face after the shifts over its size before, which is negative where it is turned over. */
const smallest = (shifts: readonly number[]): number => {
  let least: number = Infinity;
  for (let f: number = 0; f < INDICES.length; f += 3) {
    const size = (moved: 0 | 1): number => {
      const [a, b, c] = Array.from(INDICES.subarray(f, f + 3), (id) => [Math.floor(id / SIDE) + moved * shifts[id]!, id % SIDE]) as [number[], number[], number[]];
      return (b[0]! - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (b[1]! - a[1]!);
    };
    least = Math.min(least, size(1) / size(0));
  }
  return least;
};

test("Evaluate guarded local corrections only for a measured residual", () => {
  for (const width of [4, 8]) {
    const fit = (offset: number) => {
      const requests: Record<number, [number, number]> = {};
      for (let x = 0; x < SIDE; ++x)
        for (let z = 0; z < SIDE; ++z)
          requests[at(x, z)] = [x === MIDDLE && z < width ? offset : 0, Infinity];
      let visits = 0;
      const { shifts, pressed } = answer(requests, undefined, [], (_, n) => { visits += n; });
      assert.equal(visits, 0);
      assert.deepEqual(pressed, []);
      assert.ok(smallest(shifts) >= 1 - Math.abs(offset));
      for (let i = 0; i < COUNT; ++i) assert.equal(shifts[i], requests[i]![0]);
      return shifts;
    };
    const rest = fit(0);
    assert.deepEqual(fit(0.125), fit(0.125));
    assert.notDeepEqual(fit(-0.125), rest);
    assert.deepEqual(fit(0), rest);
  }
});

for (const rows of [8, 16]) {
  test(`Evaluate guarded local corrections only for a measured residual at ${rows} rows`, () => {
    // A flat chart crosses a rectangular loft. Along the chart is normal to
    // the other skin here. The opposite crossing belongs to a separate strip.
    const width = 3 * rows;
    const count = 2 * width;
    const center = width / 2 + 1;
    const least = 1 / 128;
    const step = 1 / 8;
    const positions = new Float64Array(3 * count);
    const triangles: number[] = [];
    for (let id = 0; id < count; ++id) {
      positions[3 * id] = (id < width ? 2 : -2) + (id % 3 - 1) * step;
      positions[3 * id + 1] = Math.floor((id % width) / 3) - rows / 2;
      if (id % 3 !== 2 && id % width < width - 3)
        triangles.push(id, id + 1, id + 4, id, id + 4, id + 3);
    }
    let directions = 0;
    let summed = 0;
    const fit = prepareLoftSpread({
      count, positions, indices: Uint32Array.from(triangles),
      owners: new Int32Array(count).fill(1, width),
      girths: new Float64Array(count).fill(1),
      ways: (id) => {
        assert.ok(id < width);
        ++directions;
        return [[1, 0, 0], [0, 1, 0]];
      },
      observe: (_, n) => { summed += n; },
    });
    const weights = new Float64Array(count).fill(Infinity);
    const holds = new Float64Array(3 * count);
    const solve = (shift: number, remote = 0) => {
      const wishes = new Float64Array(2 * count);
      for (const id of [center - 1, center, center + 1]) wishes[2 * id] = shift;
      wishes[0] = remote;
      return fit({ wishes, holds, weights, least, start: null });
    };
    assert.equal(directions, 0);
    const rest = solve(0);
    assert.deepEqual(solve(least / 2), rest);
    assert.equal(directions, 0);
    const corners = [0, 1, 2, 3];
    const measure = (offset: number) => {
      const right = 2 + offset;
      const solid = prepareLoftSolid({
        detail: 0.5, corners, start: [0, -5, 0], end: [0, 5, 0],
        rows: [-3, 3].map((y): AutoMovieVector3Tuple[] => [[right, y, -1], [right, y, 1], [-2, y, 1], [-2, y, -1]]),
        turns: [0, 1].map((row) => ({ row, points: corners })),
      });
      const read = (x: number) => readLoftSolid({ solid, root: 0 }, x, 0, 0)!;
      const atRest = read(2);
      assert.ok(Math.abs(atRest.distance + offset) < 1e-12);
      assert.ok(Math.abs(atRest.normal[0] - 1) < 1e-12);
      // The two surrounding samples follow the same normal displacement.
      // Zero guards keep both neighbouring tapes and the other side fixed.
      const fitted = solve(-atRest.distance);
      const { shifts, pressed } = fitted;
      assert.deepEqual(pressed, []);
      assert.equal(shifts.byteLength, 16 * count);
      const distances = (moves: Float64Array) => [-1, 0, 1].map((k) =>
        read(positions[3 * (center + k)]! + moves[2 * (center + k)]!).distance,
      );
      const before = distances(rest.shifts);
      const after = distances(shifts);
      for (const samples of [before, after]) {
        assert.ok(samples[0]! < 0 && samples[2]! > 0);
        assert.ok(Math.abs((samples[2]! - samples[0]!) / (2 * step) - 1) < 1e-12);
      }
      assert.ok(Math.abs(before[1]!) > 0);
      assert.ok(Math.abs(after[1]!) < 1e-12, `unmet crossing at ${right}: ${after[1]}`);
      for (let id = 0; id < count; ++id) {
        assert.equal(shifts[2 * id], Math.abs(id - center) <= 1 ? offset : 0);
        assert.equal(shifts[2 * id + 1], 0);
      }
      assert.equal(solve(offset, 2 * least).shifts[2 * center], shifts[2 * center]);
      return fitted;
    };
    const first = measure(least);
    assert.deepEqual(measure(least), first);
    assert.notDeepEqual(measure(-least), first);
    assert.deepEqual(measure(least), first);
    // A single bad endpoint reverses the first edge. The affected
    // triangles are reported in input order, even without a free vertex.
    const folded = solve(0, 2 * step);
    assert.ok(folded.pressed.length > 0);
    assert.deepEqual(solve(0, 2 * step), folded);
    assert.deepEqual(solve(0), rest);
    assert.equal(directions, width);
    assert.equal(summed, 0);
  });
}

test("two neighbours that wish for shifts farther apart than they are turn no face over", (): void => {
  const [one, other]: [number, number] = [at(MIDDLE, MIDDLE), at(MIDDLE + 1, MIDDLE)];
  const shifts: number[] = spread({ [one]: [2, 1], [other]: [0, 1] });
  // A face may be pressed to a half.
  assert.ok(smallest(shifts) >= 0.5 - 1e-3, `${smallest(shifts)}`);
  assert.ok(shifts[one]! > shifts[other]!);
});

test("a row that wishes for one shift gets it, and it dies away on both sides", (): void => {
  const shifts: number[] = spread(Object.fromEntries(Array.from({ length: SIDE }, (_, z) => [at(MIDDLE, z), [1, 1]])));
  for (let z: number = 0; z < SIDE; ++z) assert.ok(Math.abs(shifts[at(MIDDLE, z)]! - 1) < 0.05, `${shifts[at(MIDDLE, z)]}`);
  for (let x: number = MIDDLE; x < SIDE - 1; ++x) {
    assert.ok(shifts[at(x + 1, MIDDLE)]! < shifts[at(x, MIDDLE)]!);
    assert.ok(Math.abs(shifts[at(x, MIDDLE)]! - shifts[at(2 * MIDDLE - x, MIDDLE)]!) < 1e-3);
  }
});

test("a wish for a place on a line goes along it as if it wished for nothing", (): void => {
  const beside: number[] = [-2, -1, 1, 2].map((z) => at(MIDDLE, MIDDLE + z));
  const alone: Record<number, [number, number]> = { [at(MIDDLE, MIDDLE)]: [1, 1] };
  const wished: Record<number, [number, number]> = { ...alone };
  for (const id of beside) wished[id] = [0, 1];
  const [held, freed, none]: [number[], number[], number[]] = [spread(wished), spread(wished, undefined, beside), spread(alone)];
  for (let id: number = 0; id < COUNT; ++id) assert.ok(Math.abs(freed[id]! - none[id]!) < 1e-3, `${freed[id]} instead of ${none[id]}`);
  for (const id of beside) assert.ok(held[id]! < freed[id]!, `${held[id]} and ${freed[id]}`);
});

test("a single vertex gets a shift of many lengths, and the net round it goes along without a fold", (): void => {
  const shifts: number[] = spread({ [at(MIDDLE, MIDDLE)]: [4, 1] });
  assert.ok(smallest(shifts) >= 0.5 - 1e-3, `${smallest(shifts)}`);
  assert.ok(shifts[at(MIDDLE, MIDDLE)]! > 3, `${shifts[at(MIDDLE, MIDDLE)]}`);
});

test("a row that grows to four times its length gets there, for its faces only become longer", (): void => {
  const row: readonly number[] = [-2, -1, 0, 1, 2];
  const shifts: number[] = spread(Object.fromEntries(row.map((step) => [at(MIDDLE + step, MIDDLE), [3 * step, Infinity]])));
  for (const step of row) assert.equal(shifts[at(MIDDLE + step, MIDDLE)], 3 * step);
  assert.ok(smallest(shifts) >= 0.5 - 1e-3, `${smallest(shifts)}`);
});

test("a row that firm places push past the next one is told, and one that has room is not", (): void => {
  // The rows at the middle and beside it are fixed, two edges apart, with a free row between them.
  const pushed = (shift: number): Record<number, [number, number]> => Object.fromEntries(
    Array.from({ length: SIDE }, (_, z) => [[at(MIDDLE - 1, z), [shift, Infinity]], [at(MIDDLE + 1, z), [0, Infinity]]]).flat(),
  );
  const [past, near] = [answer(pushed(3)), answer(pushed(0.5))];
  for (const { shifts } of [past, near]) for (let z: number = 0; z < SIDE; ++z) assert.equal(shifts[at(MIDDLE + 1, z)], 0);
  assert.ok(smallest(past.shifts) < 0);
  assert.ok(past.pressed.length > 0);
  for (const id of past.pressed) assert.ok(Math.abs(Math.floor(id / SIDE) - MIDDLE) <= 1, `${id}`);
  assert.ok(smallest(near.shifts) >= 0.5 - 1e-3);
  assert.deepEqual(near.pressed, []);
});

test("a weak wish gives way to the firm ones beside it, and a part without a wish stays", (): void => {
  const owners: Int32Array = Int32Array.from({ length: COUNT }, (_, id) => (id < SIDE ? 1 : 0));
  const wished = Object.fromEntries(Array.from({ length: SIDE }, (_, z) => [at(MIDDLE, z), z === MIDDLE ? [3, 1e-3] : [1, 1]])) as Record<number, [number, number]>;
  const shifts: number[] = spread(wished, owners);
  assert.ok(shifts[at(MIDDLE, MIDDLE)]! > 0.5 && shifts[at(MIDDLE, MIDDLE)]! < 1, `${shifts[at(MIDDLE, MIDDLE)]}`);
  for (let z: number = 0; z < SIDE; ++z) assert.equal(shifts[z], 0);
});

/** Two pairs far from each other whose faces are both pressed beyond the most, in one net. */
const APART: Readonly<Record<number, readonly [number, number]>> = {
  [at(4, 4)]: [2, 1], [at(5, 4)]: [0, 1], [at(14, 15)]: [3, 1], [at(15, 15)]: [0, 1],
};

test("faces that stiffen in two places leave the shifts that a sum over all faces gives", () => {
  const work: { sum: number[]; apply: number[] } = { sum: [], apply: [] };
  const { shifts, pressed } = answer(APART, undefined, [], (kind, vertices) => work[kind].push(vertices));
  assert.deepEqual(pressed, []);
  // As read on 2026-12-28 from the solver that summed the whole matrix again each time.
  assert.deepEqual([at(4, 4), at(5, 4), at(9, 9), at(14, 15), at(15, 15), at(13, 14)].map((id) => shifts[id]), [
    1.1987885179253748, 0.7641940250088267, 0.5506458493791673, 1.6592756787119651, 1.2674338755507764, 1.2490543733509503,
  ]);
  // Only the corners of the faces that stiffened are summed again, for both places together.
  const [first, ...again] = work.sum;
  assert.equal(first, COUNT);
  assert.ok(again.length > 1, `${again.length}`);
  for (const vertices of again) assert.ok(vertices > 4 && 10 * vertices < COUNT, `${vertices} of ${COUNT}`);
  // So are what the firm shifts leave there, while each step takes the whole matrix.
  assert.deepEqual(work.apply.filter((vertices) => vertices < COUNT), again);
});

test("a spreading without a start reads the first shifts once, and one with a start reads them beside the firm ones", () => {
  const read = (start: Float64Array | null) => {
    let applied: number = 0;
    const answered = answer({ [at(MIDDLE, MIDDLE)]: [0.2, 1] }, undefined, [], (kind) => { if (kind === "apply") ++applied; }, start);
    return { ...answered, applied };
  };
  const [bare, zero, far] = [null, new Float64Array(2 * COUNT), new Float64Array(2 * COUNT).fill(0.1, 0, 2)].map(read) as [
    ReturnType<typeof read>, ReturnType<typeof read>, ReturnType<typeof read>,
  ];
  assert.deepEqual(zero.shifts, bare.shifts);
  assert.equal(zero.applied, bare.applied + 1);
  far.shifts.forEach((shift, id) => assert.ok(Math.abs(shift - bare.shifts[id]!) < 1e-3));
});

test("a face without a size that was stiffened eases again where a start moves its corners alike", () => {
  // The last vertex stands where the second does, so the second face is a line.
  const prepare = () => {
    const work: string[] = [];
    const solve = prepareLoftSpread({
      count: 4, indices: new Uint32Array([0, 1, 2, 1, 3, 2]), owners: new Int32Array(4),
      girths: new Float64Array(4).fill(1),
      positions: new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0]),
      ways: () => [[1, 0, 0], [0, 1, 0]],
      observe: (kind, vertices) => { work.push(`${kind}:${vertices}`); },
    });
    return {
      work,
      ask: (id: number) => {
        const [wishes, weights]: [Float64Array, Float64Array] = [new Float64Array(8), new Float64Array(4)];
        wishes[2 * id] = 0.25;
        weights[id] = 1;
        return solve({
          wishes, weights, least: 0, start: new Float64Array(8),
          holds: Float64Array.from({ length: 12 }, (_, i) => i % 3 === 1 ? 0 : 1),
        });
      },
    };
  };
  const [used, fresh] = [prepare(), prepare()];
  const equal = prepare();
  const together = equal.ask(0);
  assert.equal(together.shifts[2], together.shifts[6]);
  assert.equal(together.shifts[2], together.shifts[4]);
  assert.notEqual(together.shifts[0], together.shifts[2]);
  assert.equal(equal.work.filter((step) => step.startsWith("sum")).length, 1);
  const moved = used.ask(1);
  // Its corners part, so it is summed again with more stiffness.
  assert.ok(used.work.filter((step) => step.startsWith("sum")).length > 1,
    JSON.stringify({ moved, work: used.work }));
  used.work.length = 0;
  // A face that stayed stiff would need fewer rounds than one of a new net.
  assert.deepEqual(used.ask(3), fresh.ask(3));
  assert.deepEqual(used.work, fresh.work);
  assert.ok(fresh.work.filter((step) => step.startsWith("sum")).length > 1);
});

test("an unmatched diagonal across the mirror pulls both ends with equal energy", () => {
  // The triangle (1,0), (1,2), (-1,0) has area 2. Its first vertex also
  // stands at the reflected end, so it gets 2/6 of the area twice.
  const solve = prepareLoftSpread({
    count: 2, indices: new Uint32Array([0, 1, 2]), owners: new Int32Array(4),
    girths: new Float64Array([1, 2]),
    positions: new Float64Array([1, 0, 0, 1, 2, 0, -1, 0, 0, -1, 2, 0]),
    ways: () => [[0, 1, 0], [1, 0, 0]],
  });
  const edge = 1 / (2 * Math.sqrt(3));
  for (const way of [0, 1]) for (const source of [0, 1]) {
    const wishes = new Float64Array(4);
    wishes[2 * source + way] = 0.25;
    const { shifts } = solve({
      wishes, holds: new Float64Array([1, 0, 1, 1, 0, 1]),
      weights: new Float64Array([0.01, 0.01]), least: 0, start: null,
    });
    const a = shifts[way]!;
    const b = shifts[2 + way]!;
    // Unit springs and a reach of 1/4. Along, two half edges pull as
    // one. Round, the two signs cancel, and the edge to the twin
    // contributes (2a)^2 / 2 in addition to the two girth ratios.
    const left = (1 + 32 / 3) * a + edge * (way ? 4 * a : a - b);
    const right = (1 + 16 / 3) * b + edge * (way ? b / 2 : b - a);
    assert.ok(Math.abs(left - wishes[way]!) < 1e-12);
    assert.ok(Math.abs(right - wishes[2 + way]!) < 1e-12);
    assert.equal(shifts[1 - way], 0);
    assert.equal(shifts[3 - way], 0);
  }
});

test("only a component with a moving wish reads directions, once over successive solves", () => {
  const read: number[] = [];
  const solve = prepareLoftSpread({
    count: 6, indices: new Uint32Array([0, 1, 2, 3, 4, 5]), owners: new Int32Array(6),
    girths: new Float64Array(6).fill(1),
    positions: new Float64Array([0, 0, 0, 0, 1, 0, 1, 0, 0, 4, 0, 0, 4, 1, 0, 5, 0, 0]),
    ways: (id) => {
      read.push(id);
      return [[0, 1, 0], [1, 0, 0]];
    },
  });
  const request = {
    wishes: new Float64Array(12), holds: new Float64Array(18),
    weights: new Float64Array([1, 0, 0, 1, 0, 0]), least: 0, start: null,
  };
  request.holds[0] = 1;
  request.holds[9] = 1;
  assert.deepEqual(solve(request).shifts, new Float64Array(12));
  assert.deepEqual(read, []);
  request.wishes[0] = 0.125;
  const first = solve(request).shifts;
  assert.ok(first[0]! > first[2]! && first[2]! > 0);
  assert.deepEqual(first.slice(6), new Float64Array(6));
  assert.deepEqual(solve(request).shifts, first);
  assert.deepEqual(read.sort(), [0, 1, 2]);
});

test("only reads wishes for moving components and reuses scratch across repeated solves", () => {
  // Block 0: 1 moving triangle (vertices 0..2). Block 1: 40 idle triangles (vertices 3..122).
  const idleTris: number = 40;
  const vertCount: number = 3 + 3 * idleTris;
  const indices: Uint32Array = new Uint32Array(3 * (1 + idleTris));
  const positions: Float64Array = new Float64Array(3 * vertCount);
  const owners: Int32Array = new Int32Array(vertCount);
  indices.set([0, 1, 2], 0);
  positions.set([0, 0, 0, 0, 1, 0, 1, 0, 0], 0);
  for (let t: number = 0; t < idleTris; ++t) {
    const base: number = 3 + 3 * t;
    const x: number = 10 + 4 * t;
    indices.set([base, base + 1, base + 2], 3 + 3 * t);
    positions.set([x, 0, 0, x, 1, 0, x + 1, 0, 0], 3 * base);
    owners[base] = 1;
    owners[base + 1] = 1;
    owners[base + 2] = 1;
  }
  const solve = prepareLoftSpread({
    count: vertCount,
    indices,
    owners,
    girths: new Float64Array(vertCount).fill(1),
    positions,
    ways: () => [[0, 1, 0], [1, 0, 0]],
  });
  const baseWishes: Float64Array = new Float64Array(2 * vertCount);
  baseWishes[0] = 0.25;
  const holds: Float64Array = new Float64Array(3 * vertCount);
  holds[0] = 1;
  const weights: Float64Array = new Float64Array(vertCount);
  weights[0] = 1;
  let idleWishReads: number = 0;
  const countedWishes: Float64Array = new Proxy(baseWishes, {
    get(target, key): unknown {
      if (typeof key === "string") {
        const idx: number = Number(key);
        if (Number.isInteger(idx) && idx >= 6) ++idleWishReads;
      }
      return Reflect.get(target, key, target);
    },
  });
  const ref = solve({ wishes: baseWishes, holds, weights, least: 0, start: null });
  const got = solve({ wishes: countedWishes, holds, weights, least: 0, start: null });
  assert.deepEqual(got.shifts, ref.shifts);
  assert.deepEqual(got.pressed, ref.pressed);
  // Idle block has 120 vertices (240 wish entries); only the greatest-wish scan reads them (at most 1x = 240, or 0 when weight === 0).
  // Pre-fix Float64Array.from(wishes, ...) read all 240 idle entries again on every solve (>= 240 extra reads).
  assert.ok(idleWishReads <= 240, `expected <= 240 idle wish reads, got ${idleWishReads}`);
});

test("clears stale CG direction on newly firm vertices, skips empty all-firm solves, and updates pressed after erasing small shifts", () => {
  // 1. Reuse across changing firm sets on a multi-vertex grid so CG runs multiple steps
  // and reads `way` across neighbors of the newly firm vertex.
  const gridConfig = {
    indices: INDICES,
    owners: new Int32Array(COUNT),
    count: COUNT,
    girths: new Float64Array(COUNT).fill(1),
    ways: Float64Array.from({ length: 6 * COUNT }, (_, i) => [1, 0, 0, 0, 0, 1][i % 6]!),
    positions: Float64Array.from({ length: 3 * COUNT }, (_, i) => [Math.floor(i / 3 / SIDE), 0, Math.floor(i / 3) % SIDE][i % 3]!),
  };
  const gridHolds = Float64Array.from({ length: 3 * COUNT }, (_, i) => [1, 0, 1][i % 3]!);
  const reused = prepareLoftSpread(gridConfig);
  const fresh = prepareLoftSpread(gridConfig);
  const w1 = new Float64Array(2 * COUNT);
  const wt1 = new Float64Array(COUNT);
  w1[2 * at(MIDDLE, MIDDLE)] = 0.5;
  wt1[at(MIDDLE, MIDDLE)] = 1;
  // Solve 1: center vertex is free (weight 1), populating scratch `way` on it.
  reused({ wishes: w1, holds: gridHolds, weights: wt1, least: 0, start: null });
  // Solve 2: center vertex is now firm (weight Infinity), neighbor wishes to move.
  const w2 = new Float64Array(2 * COUNT);
  const wt2 = new Float64Array(COUNT);
  w2[2 * at(MIDDLE, MIDDLE)] = 0.2;
  wt2[at(MIDDLE, MIDDLE)] = Infinity;
  w2[2 * at(MIDDLE + 2, MIDDLE)] = 0.4;
  wt2[at(MIDDLE + 2, MIDDLE)] = 1;
  const secondReq = { wishes: w2, holds: gridHolds, weights: wt2, least: 0, start: null };
  assert.deepEqual(reused(secondReq), fresh(secondReq));

  const config = {
    count: 3,
    indices: new Uint32Array([0, 1, 2]),
    owners: new Int32Array([0, 0, 0]),
    girths: new Float64Array([1, 1, 1]),
    positions: new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    ways: () => [[1, 0, 0], [0, 1, 0]] as const,
  };
  const holds = new Float64Array([1, 0, 1, 1, 0, 1, 1, 0, 1]);

  // 2. All-firm moving block skips empty settle/apply calls.
  const events: string[] = [];
  const allFirm = prepareLoftSpread({
    ...config,
    observe: (work, vertices) => events.push(`${work}:${vertices}`),
  });
  const firmRes = allFirm({
    wishes: new Float64Array([0.1, 0, 0.1, 0, 0.1, 0]),
    holds,
    weights: new Float64Array([Infinity, Infinity, Infinity]),
    least: 0,
    start: null,
  });
  assert.deepEqual(events, []);
  assert.deepEqual(Array.from(firmRes.shifts), [0.1, 0, 0.1, 0, 0.1, 0]);

  // 3. Erasing a small shift (< least) that folds a face must report that face in `pressed`.
  const tinySolve = prepareLoftSpread({
    count: 3,
    indices: new Uint32Array([0, 1, 2]),
    owners: new Int32Array([0, 0, 0]),
    girths: new Float64Array([1, 1, 1]),
    positions: new Float64Array([0, 0, 0, 0.001, 0, 0, 0, 0.001, 0]),
    ways: () => [[1, 0, 0], [0, 1, 0]] as const,
  });
  // Before erasure: v0 shifts +0.0011, v1 shifts +0.0009, v2 shifts +0.0011 => edge (v0->v1) shrinks by only 20% (not pressed).
  // After erasing |shift| < 0.001: v1 becomes 0 while v0 stays +0.0011 => face inverts!
  const erasedRes = tinySolve({
    wishes: new Float64Array([0.0011, 0, 0.0009, 0, 0.0011, 0]),
    holds,
    weights: new Float64Array([Infinity, Infinity, Infinity]),
    least: 0.001,
    start: null,
  });
  assert.equal(erasedRes.shifts[2], 0);
  assert.ok(erasedRes.pressed.length > 0, "expected pressed face after erasing small shift caused fold");
});
