import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fadeHumanSclera } from "./fadeHumanSclera";

describe("end of the white of an eye", (): void => {
  test("keeps the tissue in front and has the colour of the wall from the equator on", (): void => {
    const size: number = 64;
    const wall: readonly number[] = [0.75, 0.5, 0.25];
    const tint: Float32Array = new Float32Array(3 * size * size).fill(1);
    const faded: Float32Array = fadeHumanSclera(tint, size, 0.1, 2, wall);
    const at = (x: number): number[] => Array.from(faded.subarray(3 * (32 * size + x), 3 * (32 * size + x) + 3));
    assert.deepEqual(at(32), [1, 1, 1]);
    assert.deepEqual(at(47), [1, 1, 1]);
    assert.deepEqual(at(63), wall);
    assert.ok(at(50)[2]! < 1 && at(50)[2]! > wall[2]!);
    assert.ok(tint.every((value: number): boolean => value === 1));
    const released = fadeHumanSclera(tint, size, 0.1, 2, wall, true);
    assert.notEqual(faded.buffer, tint.buffer);
    assert.equal(released.buffer, tint.buffer);
    assert.deepEqual(released, faded);
  });
});
