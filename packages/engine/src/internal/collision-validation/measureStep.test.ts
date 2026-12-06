import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieTransform } from "@automovie/interface";

import { measureStep } from "./measureStep";

const half: number = Math.SQRT1_2;
const rest: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("measureStep", (): void => {
  test("excludes cuts and declared breaks and leaves missing endpoints unsupported", (): void => {
    for (const boundary of ["cut", "discontinuity"] as const)
      assert.deepEqual(measureStep({ kind: "step", path: "$", boundary }), { success: false, type: "excluded" });
    assert.deepEqual(
      measureStep({ kind: "step", path: "$", boundary: "unavailable", before: { seconds: 0, transform: rest }, after: { seconds: 1, transform: rest } }),
      { success: false, type: "unsupported" },
    );
    assert.deepEqual(
      measureStep({ kind: "step", path: "$", boundary: "continuous", before: { seconds: 0, transform: rest } }),
      { success: false, type: "unsupported" },
    );
  });

  test("measures a 3-4-5 slide and a quarter turn against the limits", (): void => {
    const result = measureStep({
      kind: "step",
      path: "$s",
      boundary: "continuous",
      before: { seconds: 1, transform: rest },
      after: { seconds: 1, transform: { ...rest, translation: { x: 3, y: 4, z: 0 }, rotation: { x: 0, y: half, z: 0, w: half } } },
      maxDistance: 1,
      maxAngle: 2,
    });
    assert.ok(result.success && result.motion !== undefined);
    assert.equal(result.motion.distance, 5);
    assert.ok(Math.abs(result.motion.angle - Math.PI / 2) < 1e-12);
    assert.deepEqual(result.violations.map(({ path }) => path), ["$s.distance"]);
  });

  test("reports reversed clocks without measuring motion", (): void => {
    const result = measureStep({
      kind: "step",
      path: "$s",
      boundary: "continuous",
      before: { seconds: 2, transform: rest },
      after: { seconds: 1, transform: rest },
    });
    assert.ok(result.success && result.motion === undefined);
    assert.deepEqual(result.violations.map(({ kind, path }) => [kind, path]), [["temporal", "$s.after.seconds"]]);
  });
});
