import type { IAutoMovieClip, IAutoMovieProjectile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bakeProjectileTrajectory } from "./bakeProjectileTrajectory";

function near(actual: number, expected: number, tolerance: number = 1e-12): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} is not within ${tolerance} of ${expected}`,
  );
}

const LEVEL: IAutoMovieProjectile = {
  origin: { x: 0, y: 1, z: 0 },
  velocity: { x: 2, y: 0, z: 0 },
  gravity: { x: 0, y: 0, z: 0 },
};

describe("bakeProjectileTrajectory", () => {
  test("refuses a non-positive duration or frame rate", () => {
    assert.throws(() => bakeProjectileTrajectory("ball", LEVEL, 0, 24), RangeError);
    assert.throws(() => bakeProjectileTrajectory("ball", LEVEL, 1, 0), RangeError);
  });

  test("samples round(duration·fps) intervals inclusive of both ends", () => {
    const clip: IAutoMovieClip = bakeProjectileTrajectory("ball", LEVEL, 1, 4);
    assert.equal(clip.id, "trajectory:ball");
    assert.equal(clip.duration, 1);
    assert.equal(clip.tracks.length, 2);
    const [translation, rotation] = clip.tracks;
    assert.ok(translation !== undefined && rotation !== undefined);
    assert.deepEqual(translation.times, [0, 0.25, 0.5, 0.75, 1]);
    assert.deepEqual(translation.channel, { kind: "node", node: "ball", path: "translation" });
    assert.deepEqual(rotation.channel, { kind: "node", node: "ball", path: "rotation" });
    assert.equal(translation.values.length, 15);
    assert.equal(rotation.values.length, 20);
    for (let i: number = 0; i < 5; ++i) {
      near(translation.values[3 * i]!, 2 * 0.25 * i);
      near(translation.values[3 * i + 1]!, 1);
      // Without an attitude the nose follows +X: a quarter turn about +Y.
      near(rotation.values[4 * i + 1]!, Math.SQRT1_2);
      near(rotation.values[4 * i + 3]!, Math.SQRT1_2);
    }
  });

  test("keeps at least one interval for a span shorter than a frame", () => {
    const clip: IAutoMovieClip = bakeProjectileTrajectory("ball", LEVEL, 0.1, 1);
    assert.deepEqual(clip.tracks[0]!.times, [0, 0.1]);
  });

  test("bakes a stated attitude instead of the flight direction", () => {
    const fixed: IAutoMovieProjectile = {
      ...LEVEL,
      attitude: { kind: "fixed", rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const clip: IAutoMovieClip = bakeProjectileTrajectory("ball", fixed, 1, 1);
    assert.deepEqual(clip.tracks[1]!.values, [0, 0, 0, 1, 0, 0, 0, 1]);
  });
});
