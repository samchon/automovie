import assert from "node:assert/strict";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import type { IQuadrupedForeAttachment } from "../quadruped-anatomy/IQuadrupedForeAttachment";
import type { IQuadrupedForeSolution } from "../quadruped-anatomy/IQuadrupedForeSolution";
import { cutsQuadrupedForeRoot } from "../quadruped-anatomy/cutsQuadrupedForeRoot";
import { solveQuadrupedForeAttachment } from "../quadruped-anatomy/solveQuadrupedForeAttachment";
import { nearestQuadrupedForeRoot } from "./nearestQuadrupedForeRoot";

/**
 * @evidence contracts/development/testing.md#behavioral-verification The common root search reads the same constrained shoulder fit as the displayed ride. The original radial root still reaches far enough but violates flexion.
 * @evidence contracts/development/testing.md#independent-expectations For two unit bars and an ankle directly below the shoulder, flexion from down is the arccosine of half their span. At the nearest admitted root, the blade supplies 11.65 of the required 45 degrees.
 */
test("lowers the common root only as far as loaded shoulder flexion requires", (): void => {
  const target: IAutoMovieVector3 = { x: 0, y: -1.8, z: 0 };
  const pivot: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const input: Omit<IQuadrupedForeAttachment, "height"> = {
    joint: { pivot, glenoid: pivot },
    target,
    reach: { minimum: 0, maximum: 2 },
    margin: 256 * Number.EPSILON,
    upper: { x: 0, y: -1, z: 0 },
    lowerLength: 1,
    flexion: { min: 45, max: 60 },
  };
  assert.equal(fit(0), undefined);
  const chosen = nearestQuadrupedForeRoot(
    0,
    { minimum: -0.3, maximum: 0 },
    cutsQuadrupedForeRoot(input),
    input.margin,
    fit,
  );
  assert.ok(chosen !== undefined);
  const height: number = 2 * Math.cos((45 - 11.65) * Math.PI / 180) - 1.8;
  assert.ok(Math.abs(chosen.height - height) < 1e-12);
  assert.deepEqual(chosen.fit.points[4], target);

  /** Intersect the unit circles on the rear elbow branch. */
  function fit(y: number): IQuadrupedForeSolution | undefined {
    return solveQuadrupedForeAttachment({ ...input, height: y }, (shoulder) => {
      const middle: IAutoMovieVector3 = {
        x: 0,
        y: (shoulder.y + target.y) / 2,
        z: -Math.sqrt(1 - ((shoulder.y - target.y) / 2) ** 2),
      };
      return [shoulder, middle, middle, target, target];
    });
  }
});
