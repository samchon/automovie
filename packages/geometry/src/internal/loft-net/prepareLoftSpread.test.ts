import assert from "node:assert/strict";
import { test } from "vitest";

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
): { shifts: number[]; pressed: readonly number[] } {
  const wishes: Float64Array = new Float64Array(2 * COUNT);
  const weights: Float64Array = new Float64Array(COUNT);
  for (const [id, [shift, weight]] of Object.entries(wished)) {
    wishes[2 * Number(id)] = shift;
    weights[Number(id)] = weight;
  }
  const { shifts, pressed } = prepareLoftSpread({
    indices: INDICES, owners, count: COUNT, girths: new Float64Array(COUNT).fill(1),
    ways: Float64Array.from({ length: 6 * COUNT }, (_, i) => [1, 0, 0, 0, 0, 1][i % 6]!),
    positions: Float64Array.from({ length: 3 * COUNT }, (_, i) => [Math.floor(i / 3 / SIDE), 0, Math.floor(i / 3) % SIDE][i % 3]!),
  })({
    wishes, weights, least: 1e-3, start: null,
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
