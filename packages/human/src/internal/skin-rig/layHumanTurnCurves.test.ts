import { AutoMovieGeometryMath, AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import type { IAutoMovieDrivenCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { expect, test } from "vitest";

import { layHumanTurnCurves } from "./layHumanTurnCurves";

test.each([[[12, 24]], [[10, 20, 30]]])("shapes read at the angles %j hold a point still over the whole turn", (angles): void => {
  const curves: IAutoMovieDrivenCurve[] = layHumanTurnCurves(angles);
  const weights = curves.map((curve) => AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(curve));
  angles.forEach((angle, i): void => assert.deepEqual(weights.map((weigh): number => weigh(angle)), angles.map((_, k): number => (k === i ? 1 : 0))));
  assert.deepEqual(weights.map((weigh): number => weigh(0)), angles.map((): number => 0));

  /** What a point 0.1 m from the axis moves before the turn, and a corrective that grows with the angle. */
  const moved = (angle: number): [number, number] => {
    const turn: number = (angle * Math.PI) / 180;
    return [0.1 * (AutoMovieGeometryMath.cos(turn) - 1) + (angles.length > 2 ? 0.0002 * angle : 0), -0.1 * AutoMovieGeometryMath.sin(turn)];
  };
  for (let angle: number = 0; angle <= angles.at(-1)!; angle += 0.25)
    for (const axis of [0, 1] as const) {
      const held: number = angles.reduce((sum, at, i): number => sum + weights[i]!(angle) * moved(at)[axis], 0);
      expect(Math.abs(held - moved(angle)[axis]), `${angle} degrees`).toBeLessThan(4e-6);
    }
});
