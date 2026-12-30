import type {
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasTessellation64,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCurve } from "../curve/AutoMovieGeometryCurve";
import type { IAutoMovieBicubicAtlasPlan64 } from "./IAutoMovieBicubicAtlasPlan64";

const ATLAS_SIDES: readonly (readonly number[])[] = [
  [0, 1, 2, 3],
  [3, 7, 11, 15],
  [12, 13, 14, 15],
  [0, 4, 8, 12],
];

function makePlanInput(
  scale: number,
  liftZ: number = 0,
): IAutoMovieBicubicAtlasTessellation64.IInput {
  const ids: number[] = Array.from({ length: 16 }, (_, i: number): number => i);
  const controlsMm: AutoMovieVector3Tuple[] = ids.map(
    (id: number): AutoMovieVector3Tuple => [
      (id % 4) * scale,
      id === 5 || id === 6 || id === 9 || id === 10 ? liftZ * scale : 0,
      Math.floor(id / 4) * scale,
    ],
  );
  return {
    topologyDomain: "plan-test",
    controlsMm,
    patches: [{ id: "p0", controlIds: ids }],
    toleranceMm: 0.1 * scale,
    maxCells: 16,
    maxVerticesPerChunk: 64,
  };
}

describe("IAutoMovieBicubicAtlasPlan64", (): void => {
  test("IResult.norm and IResult.cross stay accurate across extreme scales, preserve raw units, and reuse the prepared plan across probes", (): void => {
    const baseInput: IAutoMovieBicubicAtlasTessellation64.IInput = makePlanInput(1, 0);
    let controlReads: number = 0;
    const observedInput: IAutoMovieBicubicAtlasTessellation64.IInput = {
      ...baseInput,
      controlsMm: new Proxy(baseInput.controlsMm, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++controlReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const plan: IAutoMovieBicubicAtlasPlan64.IResult =
      AutoMovieGeometryCurve.bicubicAtlasPlan64(observedInput, ATLAS_SIDES);
    const readsAfterBuild: number = controlReads;
    assert.ok(readsAfterBuild > 0);

    // Overflow-safe norm across extreme scales 1e-200 .. 1e200 without rebuilding plan.
    for (const s of [1e-200, 1e-6, 1, 1e6, 1e200]) {
      const n: number = plan.norm([3 * s, 4 * s, 0]);
      assert.ok(Number.isFinite(n));
      assert.ok(Math.abs(n - 5 * s) <= 1e-12 * 5 * s);
    }
    assert.equal(plan.norm([0, 0, 0]), 0);

    // Cross product preserves raw bilinear product units (unnormalized) and right-hand orientation.
    for (const s of [1e-4, 1, 1e4]) {
      const a: AutoMovieVector3Tuple = [2 * s, 0, 0];
      const b: AutoMovieVector3Tuple = [0, 3 * s, 0];
      const c: AutoMovieVector3Tuple = plan.cross(a, b);
      assert.deepEqual(c, [0, 0, 6 * s * s]);
      const rev: AutoMovieVector3Tuple = plan.cross(b, a);
      assert.deepEqual(rev, [0, 0, -6 * s * s]);
      assert.deepEqual(plan.cross(a, a), [0, 0, 0]);
    }

    // Repeated norm/cross probes perform zero input reads or plan rebuilds.
    assert.equal(controlReads, readsAfterBuild);

    // Edit -> undo parity against fresh cold plan.
    const editedPlan = AutoMovieGeometryCurve.bicubicAtlasPlan64(
      makePlanInput(1, 2),
      ATLAS_SIDES,
    );
    const restoredPlan = AutoMovieGeometryCurve.bicubicAtlasPlan64(
      makePlanInput(1, 0),
      ATLAS_SIDES,
    );
    assert.notDeepEqual(editedPlan.plans[0]!.grid, plan.plans[0]!.grid);
    assert.deepEqual(restoredPlan.plans, plan.plans);
    assert.equal(restoredPlan.norm([3, 4, 12]), plan.norm([3, 4, 12]));
    assert.deepEqual(
      restoredPlan.cross([1, 2, 3], [4, 5, 6]),
      plan.cross([1, 2, 3], [4, 5, 6]),
    );
  });
});
