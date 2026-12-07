import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { arcNodes } from "./arcNodes";

describe("arcNodes", (): void => {
  test("emits circumscribed arc vertices only at right-turn corners and skips left-turn corners", (): void => {
    // Winding in XZ where cross = ix * oz - iz * ox < 0 is a right turn:
    // (0,0)->(2,0)->(2,2)->(0,2) has ix=2, iz=0, ox=0, oz=2 -> cross = +4 (left turns -> zero arc nodes!).
    assert.deepEqual(
      arcNodes(
        [
          { x: 0, y: 0, z: 0 },
          { x: 2, y: 0, z: 0 },
          { x: 2, y: 0, z: 2 },
          { x: 0, y: 0, z: 2 },
        ],
        0.5,
      ),
      [],
    );

    // Reversed winding (0,0)->(0,2)->(2,2)->(2,0) makes four 90° right turns (cross = -4),
    // each split into ceil(90° / 45°) = 2 steps of 45°, so 4 * 2 = 8 circumscribed vertices at distance 0.5 / cos(22.5°)!
    const wrapped = arcNodes(
      [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 2 },
        { x: 2, y: 0, z: 2 },
        { x: 2, y: 0, z: 0 },
      ],
      0.5,
    );
    assert.equal(wrapped.length, 8);
    const expectedReach: number = 0.5 / Math.cos(Math.PI / 8);
    const firstDist: number = Math.hypot(wrapped[0]!.x - 0, wrapped[0]!.z - 0);
    assert.ok(Math.abs(firstDist - expectedReach) <= 1e-12);
  });
});
