import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairLockCard } from "./IHumanHairLockCard";
import { emitHumanHairCards } from "./emitHumanHairCards";

/** An upright strip of 2 centimetres ahead of the head, `rows` stations long. */
function strip(ahead: number, columns: number, rows: number): IHumanHairLockCard {
  return {
    group: { members: [0], leader: 0 }, deep: false, crossed: false, columns, length: 0.1,
    rows: Array.from({ length: rows }, (_: unknown, i: number): number => i),
    along: Float64Array.from({ length: rows }, (_: unknown, i: number): number => i / (rows - 1)),
    rails: Float64Array.from({ length: 3 * columns * rows }, (_: unknown, i: number): number => {
      const at: number = Math.floor(i / 3);
      return [ahead, -0.1 * Math.floor(at / columns) / (rows - 1), 0.02 * ((at % columns) / (columns - 1) - 0.5)][i % 3]!;
    }),
    paths: new Float64Array(3 * rows), halves: new Float64Array(2 * rows).fill(0.01),
  };
}

test("strips share no vertex, use each of theirs and come from the inside out", (): void => {
  const outer: IHumanHairLockCard = strip(0.12, 2, 4);
  const inner: IHumanHairLockCard = strip(0.1, 3, 2);
  const tile = (x: number) => ({ x, y: 8, width: 32, height: 64 });
  const { positions, indices, uvs }: IAutoMovieMesh = emitHumanHairCards(
    [outer, inner], { size: 128, tiles: [tile(0), tile(64)] }, [0, 0, 0],
  );
  assert.equal(positions.length, 3 * (2 * 4 + 3 * 2));
  assert.equal(indices!.length, 12 * (1 * 3 + 2 * 1));
  assert.equal(new Set(indices!).size, positions.length / 3);
  // The inner strip was given second and is drawn first, with its own picture.
  for (let vertex: number = 0; vertex < positions.length / 3; ++vertex) {
    assert.equal(positions[3 * vertex], vertex < 6 ? 0.1 : 0.12);
    const u: number = 128 * uvs![2 * vertex]!;
    assert.ok(vertex < 6 ? u >= 64 && u <= 96 : u >= 0 && u <= 32, `${vertex}: ${u}`);
  }
  for (let i: number = 0; i < indices!.length; i += 3)
    assert.equal(new Set([0, 1, 2].map((k: number): boolean => indices![i + k]! < 6)).size, 1);
});
