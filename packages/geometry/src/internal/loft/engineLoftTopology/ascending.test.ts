import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IRingVertex } from "./IRingVertex";
import { ascending } from "./ascending";

function walk(ring: number[], phases: number[]): IRingVertex[] {
  const cursor = ascending(ring, phases);
  const vertices = ring.map(() => {
    const { index, phase } = cursor;
    cursor.advance();
    return { index, phase };
  });
  assert.equal(cursor.index, vertices[0]!.index);
  assert.equal(cursor.phase, vertices[0]!.phase + 2 * Math.PI);
  return vertices;
}

describe("ascending", () => {
  test("starts at the least reduced phase and unwraps the rest past it", () => {
    const out: IRingVertex[] = walk([10, 11, 12], [1, -0.5, 0.2]);
    assert.deepEqual(
      out.map((v: IRingVertex): number => v.index),
      [12, 10, 11],
    );
    assert.equal(out[0]!.phase, 0.2);
    assert.equal(out[1]!.phase, 1);
    // -0.5 reduces into [0, 2π) once.
    assert.equal(out[2]!.phase, -0.5 + 2 * Math.PI);
  });

  test("reduces phases beyond one turn and keeps them increasing", () => {
    // Cyclic order 3, 5, 1 after reduction: the ring starts at its third vertex.
    const out: IRingVertex[] = walk(
      [0, 1, 2],
      [2 * Math.PI + 3, 2 * Math.PI + 5, 4 * Math.PI + 1],
    );
    assert.deepEqual(
      out.map((v: IRingVertex): number => v.index),
      [2, 0, 1],
    );
    for (let k: number = 1; k < out.length; k++)
      assert.ok(out[k]!.phase > out[k - 1]!.phase);
    assert.ok(out[out.length - 1]!.phase - out[0]!.phase < 2 * Math.PI);
  });
});
