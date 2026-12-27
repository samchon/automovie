import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanPickedHairRoots } from "./IHumanPickedHairRoots";
import { pickHumanHairRoots } from "./pickHumanHairRoots";

/** Follicles evenly along a metre. */
const COUNT: number = 40_000;
const roots: IHumanHairRoots = {
  count: COUNT,
  positions: Float64Array.from({ length: 3 * COUNT }, (_: unknown, i: number): number => i % 3 === 0 ? i / 3 / COUNT : 0),
  normals: new Float64Array(3 * COUNT).fill(1),
  edges: new Float64Array(COUNT),
  keys: Uint32Array.from({ length: COUNT }, (_: unknown, i: number): number => i),
};

/** Follicles that a tenth of the metre's hairs stand for. */
function cover({ positions, stands }: IHumanPickedHairRoots, tenth: number, count: number): number {
  let sum: number = 0;
  for (let i: number = 0; i < count; ++i) if (Math.floor(10 * positions[3 * i]!) === tenth) sum += stands[i]!;
  return sum;
}

test("a uniform draw needs no visibility reads and keeps the order and inverse chances", (): void => {
  const small: IHumanHairRoots = { ...roots, count: 32 };
  let reads: number = 0;
  const visible = (): number => { ++reads; return 0; };
  for (const budget of [0, 32, 7]) {
    const reference = pickHumanHairRoots(small, budget, visible);
    assert.equal(reads, budget === 7 ? small.count : 0);
    const plain = pickHumanHairRoots(small, budget);
    assert.deepEqual(plain, reference);
    assert.equal(plain.count, budget);
    assert.equal(new Set(plain.keys).size, budget);
  }
  // No ranking can depend on visibility when all or none are drawn.
  assert.equal(reads, small.count);
});

test("single hairs stand where the scalp shows and the cover stays even", (): void => {
  const picked: IHumanPickedHairRoots = pickHumanHairRoots(roots, 8_000, (i: number): number => i < COUNT / 10 ? 1 : 0);
  assert.equal(picked.count, 8_000);
  const shown: number[] = [...picked.stands].filter((_: number, i: number): boolean => picked.positions[3 * i]! < 0.1);
  // Every follicle in the open is drawn, but for the few that the order leaves out.
  assert.ok(shown.length > 0.97 * COUNT / 10);
  assert.ok(shown.every((stand: number): boolean => stand === 1));
  // The rest share 4,000 hairs, nine each. A tenth holds 444 of them, with a
  // spread of a twentieth, and four spreads pass.
  for (let tenth: number = 0; tenth < 10; ++tenth)
    assert.ok(Math.abs(cover(picked, tenth, 8_000) / (COUNT / 10) - 1) < 0.2, `${tenth}`);
  // A shorter lead thins every place alike.
  const half: number[] = Array.from({ length: 10 }, (_: unknown, tenth: number): number => cover(picked, tenth, 4_000));
  assert.ok(Math.max(...half) < 1.4 * Math.min(...half));
});

test("a budget for every follicle draws them all as they are", (): void => {
  const picked: IHumanPickedHairRoots = pickHumanHairRoots(roots, COUNT, (): number => 0.2);
  assert.ok(picked.stands.every((stand: number): boolean => stand === 1));
  assert.equal(new Set(picked.keys).size, COUNT);
});

test("a budget under what shows still stands for all of the hair", (): void => {
  // Every follicle asks for half a chance, 20,000 hairs in all, and 5,000 are drawn.
  const picked: IHumanPickedHairRoots = pickHumanHairRoots(roots, 5_000, (): number => 0.5);
  assert.equal(picked.count, 5_000);
  assert.ok(picked.stands.every((stand: number): boolean => Math.abs(stand - 8) < 1e-9));
  // Twice the share is drawn twice as often, each for half as many, so the cover stays even.
  // A tenth holds 333 hairs or more, with a spread of a twentieth, and four spreads pass.
  const uneven: IHumanPickedHairRoots = pickHumanHairRoots(roots, 5_000, (i: number): number => i < COUNT / 2 ? 1 : 0.5);
  for (let tenth: number = 0; tenth < 10; ++tenth)
    assert.ok(Math.abs(cover(uneven, tenth, 5_000) / (COUNT / 10) - 1) < 0.2, `${tenth}`);
});

test("a follicle that asks for nothing is never drawn over the budget", (): void => {
  const picked: IHumanPickedHairRoots = pickHumanHairRoots(roots, 5_000, (i: number): number => i % 4 === 0 ? 0 : 1);
  assert.equal(picked.count, 5_000);
  assert.ok(picked.keys.every((key: number): boolean => key % 4 !== 0));
  assert.ok(picked.stands.every((stand: number): boolean => Math.abs(stand - 6) < 1e-9));
  assert.equal(new Set(picked.keys).size, 5_000);
});
