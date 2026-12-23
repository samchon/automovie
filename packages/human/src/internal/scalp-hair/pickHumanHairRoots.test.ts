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
