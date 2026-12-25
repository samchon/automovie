import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fitCurve } from "./fitCurve";
import { fitTurning } from "./fitTurning";

/** A tremor of 1 mm at 40 rad/s, whose speed is up to 0.04 m/s. */
const [WIDTH, FREQUENCY]: readonly [number, number] = [0.001, 40];

/** The curve of the tremor over a second, by the errors of its value and of its speed. */
function fit(tolerance: number, rate?: number): IAutoMovieStagedCurve {
  const curve = fitCurve({
    kind: "scalar", seconds: [0, 1], tolerance, ...(rate === undefined ? {} : { rate }), name: "A tremor", tell: ({ reason }) => assert.fail(reason),
    read: (second) => ({
      success: true,
      value: { values: Float64Array.of(WIDTH * Math.sin(FREQUENCY * second)), rates: Float64Array.of(WIDTH * FREQUENCY * Math.cos(FREQUENCY * second)) },
    }),
  });
  assert.ok(curve.success);
  return curve.value;
}

/** The greatest error of the speed of a curve. */
function missedBy(curve: IAutoMovieStagedCurve): number {
  const [value, rate]: readonly [Float64Array, Float64Array] = [new Float64Array(1), new Float64Array(1)];
  return Math.max(...Array.from({ length: 1000 }, (_, index) => {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, index / 1000, "right", value, rate, 0);
    return Math.abs(rate[0]! - WIDTH * FREQUENCY * Math.cos((FREQUENCY * index) / 1000));
  }));
}

describe("A curve of a movement that is known at every second", (): void => {
  test("a tremor below the error of a place is followed where its speed is asked for", (): void => {
    const [loose, rate]: readonly [IAutoMovieStagedCurve, number] = [fit(0.05), 0.002];
    assert.equal(loose.times.length, 2);
    assert.ok(missedBy(loose) > rate);
    // A cubic is compared near the places at which its speed errs most, so little is missed between them.
    assert.ok(missedBy(fit(0.05, rate)) <= 1.1 * rate);
  });

  test("fitCurve and fitTurning stop on a kink stall or time floor without runaway halving", (): void => {
    let curveReads: number = 0;
    const curveFindings: number[] = [];
    const jumped = fitCurve({
      kind: "scalar",
      seconds: [0, 1],
      tolerance: 0.001,
      shortest: 0.001,
      name: "A jump",
      tell: (finding) => curveFindings.push(Number(finding.value)),
      read: (second) => {
        ++curveReads;
        return {
          success: true,
          value: { values: Float64Array.of(second < 0.5 ? 0 : 1), rates: Float64Array.of(0) },
        };
      },
    });
    assert.ok(jumped.success);
    assert.equal(curveFindings.length, 1);
    assert.ok(curveReads < 40, `expected bounded reads on kink, got ${curveReads}`);

    let turningReads: number = 0;
    const turningFindings: number[] = [];
    const turning = fitTurning(
      [0, 1],
      (second) => {
        ++turningReads;
        const step: number = second < 0.5 ? 0 : 2;
        return {
          success: true,
          value: {
            mass: 10,
            centre: { x: 0, y: 0, z: 0 },
            velocity: { x: 0, y: 0, z: 0 },
            turning: { x: step, y: 0, z: 0 },
          },
        };
      },
      9.81,
      0.001,
      (finding) => turningFindings.push(Number(finding.value)),
      0.001,
    );
    assert.ok(turning.success);
    assert.equal(turningFindings.length, 1);
    assert.ok(turningReads < 80, `expected bounded reads on turning kink, got ${turningReads}`);
  });
});
