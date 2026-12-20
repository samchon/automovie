import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareSlerpTrackSegments } from "./prepareSlerpTrackSegments";

describe("prepareSlerpTrackSegments", () => {
  test("reads each key once in preparation and slerps each segment by its u", () => {
    const half: number = Math.SQRT1_2;
    const keys: number[][] = [
      [0, 0, 0, 1],
      [0, half, 0, half],
      [0, 1, 0, 0],
    ];
    const reads: number[] = [];
    const read = prepareSlerpTrackSegments((index: number): number[] => {
      reads.push(index);
      return keys[index]!.slice();
    }, 2);
    assert.deepEqual(reads, [0, 1, 2]);
    // Halfway from identity to 90 degrees about +Y is 45 degrees about +Y.
    const q: number[] = read(0.5, 0);
    assert.ok(Math.abs(q[1]! - Math.sin(Math.PI / 8)) < 1e-15);
    assert.ok(Math.abs(q[3]! - Math.cos(Math.PI / 8)) < 1e-15);
    const end: number[] = read(1, 1);
    assert.ok(Math.abs(end[1]! - 1) < 1e-15);
    assert.deepEqual(reads, [0, 1, 2]);
  });
});
