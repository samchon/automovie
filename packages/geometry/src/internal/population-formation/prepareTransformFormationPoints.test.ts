import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFormationMotionState, IAutoMovieVector3 } from "@automovie/interface";

import { watchMath } from "../test/watchMath";
import { prepareTransformFormationPoints } from "./prepareTransformFormationPoints";

const ANCHOR: IAutoMovieVector3 = { x: 10, y: 1, z: -5 };

describe("prepareTransformFormationPoints", () => {
  test("spreads, turns, rolls and moves the points of a unit", () => {
    // Facing +X and turned to -Z, with a quarter roll that takes +X to +Y and +Y to -X.
    const at = prepareTransformFormationPoints(ANCHOR, 90)({
      translation: { x: 1, y: 2, z: 3 },
      facingOffsetDeg: 90,
      tilt: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      spacingScale: { lateral: 2, depth: 3 },
    });
    for (const [point, want] of [
      // The anchor carries the translation alone.
      [ANCHOR, { x: 11, y: 3, z: -2 }],
      // 2 m to the side become 4 along -X, which rolls to -Y.
      [{ x: 10, y: 1, z: -7 }, { x: 11, y: -1, z: -2 }],
      // 3 m ahead become 9 along -Z, and 2 m of height roll to -X.
      [{ x: 13, y: 3, z: -5 }, { x: 9, y: 3, z: -11 }],
    ] as const)
      assert.ok(vclose(at(point), want, 1e-13), JSON.stringify(at(point)));
  });

  test("turns its frame once for each state, however many points it carries", () => {
    const states: IAutoMovieFormationMotionState[] = Array.from({ length: 4 }, (_, i) => ({
      translation: { x: i, y: 0, z: 0 }, facingOffsetDeg: 100 + i, spacingScale: { lateral: 2, depth: 3 },
    }));
    for (const count of [8, 16]) {
      const points: IAutoMovieVector3[] = Array.from({ length: count }, (_, i) => ({ x: i, y: 0.5, z: -i }));
      let together: IAutoMovieVector3[] = [];
      let apart: IAutoMovieVector3[] = [];
      // Above 45 degrees a frame reduces the angle of each heading once.
      const reductions: number = watchMath("trunc", (): void => {
        const read = prepareTransformFormationPoints(ANCHOR, 100);
        together = states.flatMap((state) => points.map(read(state)));
      }).length;
      const control: number = watchMath("trunc", (): void => {
        apart = states.flatMap((state) =>
          points.map((point) => prepareTransformFormationPoints(ANCHOR, 100)(state)(point)));
      }).length;
      const bound: number = states.length + 1;
      assert.ok(reductions > 0 && reductions <= bound, `${reductions} reductions`);
      assert.ok(control > bound, `${control} reductions`);
      assert.deepEqual(together, apart);
    }
  });
});
