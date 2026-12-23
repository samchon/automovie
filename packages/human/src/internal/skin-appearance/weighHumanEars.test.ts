import assert from "node:assert/strict";
import { test } from "vitest";

import { weighHumanEars } from "./weighHumanEars";

/** A sheet of unit steps, 33 by 33, whose middle 31 by 31 are an ear. */
function sheet(scale: number): { positions: number[]; indices: number[]; ear: Uint8Array } {
  const positions: number[] = [];
  const indices: number[] = [];
  const ear: Uint8Array = new Uint8Array(33 * 33);
  for (let y: number = 0; y < 33; ++y)
    for (let x: number = 0; x < 33; ++x) {
      const v: number = 33 * y + x;
      positions.push(scale * x, scale * y, 1);
      ear[v] = Number(x > 0 && x < 32 && y > 0 && y < 32);
      if (x < 32 && y < 32) indices.push(v, v + 1, v + 33, v + 1, v + 34, v + 33);
    }
  return { positions, indices, ear };
}

test("an ear is free in its middle and ends without an edge at any size", (): void => {
  for (const scale of [1, 0.003]) {
    const { positions, indices, ear }: ReturnType<typeof sheet> = sheet(scale);
    const weights: Float32Array = weighHumanEars(positions, indices, ear);
    const row: number[] = [...weights.subarray(33 * 16, 33 * 17)];
    // The border is the first ear column, so the middle is 15 steps away.
    assert.deepEqual([row[0], row[1], row[6], row[11], row[16]], [0, 0, 0, 1, 1]);
    assert.ok(row[7]! > 0 && row[7]! < row[8]! && row[8]! < row[9]! && row[9]! < 1);
    // The rise takes a third of the way, so no step takes more than a half of it.
    for (let i: number = 1; i < 33; ++i) assert.ok(Math.abs(row[i]! - row[i - 1]!) < 0.4);
  }
});

test("an ear that shares no triangle with the head is free as a whole", (): void => {
  const weights: Float32Array = weighHumanEars([0, 0, 1, 1, 0, 1, 0, 1, 1], [0, 1, 2], new Uint8Array(3).fill(1));
  assert.deepEqual([...weights], [1, 1, 1]);
});
