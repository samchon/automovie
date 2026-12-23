import type { IAutoMovieModelJointLimit, IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measuredFlexion } from "./measuredFlexion";

/** A bone that points `ahead` degrees from straight down toward +Z. */
function bone(ahead: number): IAutoMovieTransform {
  const half: number = ((180 - ahead) * Math.PI) / 360;
  return {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** The compiled range of a bone that rides another, both in the side view. */
function limit(spec: IAutoMovieModelJointLimit, ahead: number, parent: number = 0) {
  const range = measuredFlexion(spec, { x: 1, y: 0, z: 0 }, bone(ahead), bone(parent));
  return [range.min, range.max] as const;
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value, i) =>
    assert.ok(Math.abs(value - expected[i]!) < 1e-9, `${actual} is not ${expected}`),
  );
}

describe("measuredFlexion", (): void => {
  test("reads an included angle as offsets from rest on both sides", (): void => {
    // Straight at rest: 160 degrees remain to 20, and 14 beyond straight to 194.
    near(limit({ type: "included", side: "caudal", flexion: 20, extension: 194 }, 0), [-14, 160]);
    near(limit({ type: "included", side: "cranial", flexion: 20, extension: 194 }, 0), [-160, 14]);
    // A pastern 32.6 degrees ahead of its cannon stands overextended at 212.6.
    near(limit({ type: "included", side: "caudal", flexion: 105, extension: 251.8 }, 32.6), [-39.2, 107.6]);
  });

  test("keeps a rest that stands on the end of its range", (): void => {
    near(limit({ type: "included", side: "cranial", flexion: 40, extension: 180 }, 0), [-140, 0]);
    near(limit({ type: "included", side: "caudal", flexion: 40, extension: 147.4 }, -32.6), [0, 107.4]);
    near(limit({ type: "included", side: "caudal", flexion: 147.4, extension: 180 }, -32.6), [-32.6, 0]);
  });

  test("refuses a rest outside its measured range with both numbers", (): void => {
    assert.throws(
      () => limit({ type: "included", side: "cranial", flexion: 40, extension: 178 }, 0),
      /Rests at 180 degrees, outside its measured 40 to 178/,
    );
    assert.throws(
      () => limit({ type: "included", side: "caudal", flexion: 100, extension: 180 }, -90),
      /Rests at 90 degrees, outside its measured 100 to 180/,
    );
    assert.throws(
      () => limit({ type: "rig", range: { min: 10, max: 20 }, bone: 0 }, 0),
      /Rests at 0 degrees from the source rig's rest, outside its 10 to 20/,
    );
  });

  test("moves a source rig's range to this rest", (): void => {
    near(limit({ type: "rig", range: { min: -10, max: 20 }, bone: 0 }, 5), [-5, 25]);
  });

  test("refuses a measurement that is no angle or misses its end", (): void => {
    for (const [flexion, extension] of [[50, 40], [-1, 40], [10, 361], [10, NaN]] as const)
      assert.throws(() => limit({ type: "included", side: "caudal", flexion, extension }, 0),
        /Invalid measured included angle/);
    const { extension: _, ...missing } = { type: "included", side: "caudal", flexion: 20, extension: 0 } as const;
    assert.throws(() => limit(missing as IAutoMovieModelJointLimit, 0), /Invalid measured included angle/);
  });
});
