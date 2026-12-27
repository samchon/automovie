import assert from "node:assert/strict";
import { test } from "vitest";

import { spreadLoftShifts } from "./spreadLoftShifts";

/** Vertices along each side of a flat square net with edges of 1. */
const SIDE: number = 21;
const COUNT: number = SIDE * SIDE;
const at = (x: number, z: number): number => x * SIDE + z;
const MIDDLE: number = (SIDE - 1) / 2;

/** Both faces of the square, as a closed mesh has them. */
const INDICES: Uint32Array = Uint32Array.from(Array.from({ length: (SIDE - 1) ** 2 }, (_, i) => {
  const [x, z]: [number, number] = [Math.floor(i / (SIDE - 1)), i % (SIDE - 1)];
  const [a, b, c, d] = [at(x, z), at(x + 1, z), at(x + 1, z + 1), at(x, z + 1)];
  return [a, b, c, a, c, d, c, b, a, d, c, a];
}).flat());

/** Shifts along x that these vertices of the net end up with, where some wish for one, and some leave x free. */
function spread(
  wished: Readonly<Record<number, readonly [shift: number, weight: number]>>, owners: Int32Array = new Int32Array(COUNT), free: readonly number[] = [],
): number[] {
  const wishes: Float64Array = new Float64Array(3 * COUNT);
  const weights: Float64Array = new Float64Array(COUNT);
  for (const [id, [shift, weight]] of Object.entries(wished)) {
    wishes[3 * Number(id)] = shift;
    weights[Number(id)] = weight;
  }
  const shifts: Float64Array = spreadLoftShifts({
    indices: INDICES, owners, count: COUNT, wishes, weights, least: 1e-3, start: null,
    holds: Float64Array.from({ length: 6 * COUNT }, (_, i) => [free.includes(Math.floor(i / 6)) ? 0 : 1, 0, 0, 1, 0, 1][i % 6]!),
    positions: Float64Array.from({ length: 3 * COUNT }, (_, i) => [Math.floor(i / 3 / SIDE), 0, Math.floor(i / 3) % SIDE][i % 3]!),
  });
  for (let i: number = 0; i < shifts.length; ++i) if (i % 3) assert.equal(shifts[i], 0);
  return Array.from({ length: COUNT }, (_, id) => shifts[3 * id]!);
}

/** Greatest difference of the shifts between neighbours, for each length between them. */
const steepest = (shifts: readonly number[]): number => INDICES.reduce((most, from, i) => {
  const to: number = INDICES[i % 3 === 2 ? i - 2 : i + 1]!;
  const length: number = Math.sqrt((Math.floor(from / SIDE) - Math.floor(to / SIDE)) ** 2 + (from % SIDE - to % SIDE) ** 2);
  return Math.max(most, Math.abs(shifts[from]! - shifts[to]!) / length);
}, 0);

test("two neighbours that wish for shifts farther apart than they are turn no face over", (): void => {
  const [one, other]: [number, number] = [at(MIDDLE, MIDDLE), at(MIDDLE + 1, MIDDLE)];
  const shifts: number[] = spread({ [one]: [2, 1], [other]: [0, 1] });
  // Half of the distance is allowed.
  assert.ok(steepest(shifts) <= 0.5 + 1e-3, `${steepest(shifts)}`);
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
  assert.ok(steepest(shifts) <= 0.5 + 1e-3, `${steepest(shifts)}`);
  assert.ok(shifts[at(MIDDLE, MIDDLE)]! > 3, `${shifts[at(MIDDLE, MIDDLE)]}`);
});

test("a weak wish gives way to the firm ones beside it, and a part without a wish stays", (): void => {
  const owners: Int32Array = Int32Array.from({ length: COUNT }, (_, id) => (id < SIDE ? 1 : 0));
  const wished = Object.fromEntries(Array.from({ length: SIDE }, (_, z) => [at(MIDDLE, z), z === MIDDLE ? [3, 1e-3] : [1, 1]])) as Record<number, [number, number]>;
  const shifts: number[] = spread(wished, owners);
  assert.ok(shifts[at(MIDDLE, MIDDLE)]! > 0.5 && shifts[at(MIDDLE, MIDDLE)]! < 1, `${shifts[at(MIDDLE, MIDDLE)]}`);
  for (let z: number = 0; z < SIDE; ++z) assert.equal(shifts[z], 0);
});
