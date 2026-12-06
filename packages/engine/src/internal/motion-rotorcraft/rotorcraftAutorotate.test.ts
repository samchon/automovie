import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionRotorcraft } from "../../motion/AutoMovieEngineMotionRotorcraft";
import { rotorcraftAutorotate } from "./rotorcraftAutorotate";

const key = (time: number): AutoMovieEngineMotionRotorcraft.IAutorotationKey => ({
  time,
  position: { x: 0, y: 0, z: 0 },
  velocity: { x: 0, y: 0, z: 0 },
  pitch: 0,
  speed: 0,
});
const entry = (y: number, ground: number, flare: number): AutoMovieEngineMotionRotorcraft.IAutorotation => ({
  position: { x: 0, y, z: 0 },
  velocity: { x: 0, y: 0, z: 0 },
  time: 0,
  ground,
  speed: 30,
  spin: "clockwise",
  heading: 0,
  pitch: 0,
  flare,
  sink: 5,
  keys: [key(1), key(2), key(3)],
});

describe("rotorcraftAutorotate", (): void => {
  test("refuses an entry at or below the flare marker above the ground", (): void => {
    for (const [y, ground, flare] of [
      [15, 5, 10],
      [4, 5, 10],
    ] as const) {
      const result = rotorcraftAutorotate(entry(y, ground, flare));
      assert.equal(result.success, false);
      if (!result.success) {
        assert.equal(result.type, "height");
        assert.equal(result.axis, "position.y");
        assert.equal(result.value, y);
      }
    }
  });

  test("measures a negative flare marker from the ground itself", (): void => {
    const result = rotorcraftAutorotate(entry(5, 5, -3));
    assert.equal(result.success, false);
    if (!result.success) assert.equal(result.type, "height");
  });
});
