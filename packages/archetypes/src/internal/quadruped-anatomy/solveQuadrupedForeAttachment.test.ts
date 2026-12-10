import assert from "node:assert/strict";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import type { IQuadrupedForeAttachment } from "./IQuadrupedForeAttachment";
import type { IQuadrupedForeSolution } from "./IQuadrupedForeSolution";
import { leastQuadrupedScapula } from "./leastQuadrupedScapula";
import { solveQuadrupedForeAttachment } from "./solveQuadrupedForeAttachment";

/**
 * A rearward foot forces a shoulder turn even though the rest shoulder
 * reaches. The selected angle keeps the upper joint at its flexion limit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Reach from the rest shoulder remains possible while the upper joint's limit requires the blade to move.
 * @evidence contracts/development/testing.md#behavioral-verification The constrained attachment receives an exact two-link reference fit on its fore branch.
 * @evidence contracts/development/testing.md#independent-expectations The analytic circle intersection of two unit links at five degrees supplies the independent flexion limit and the retained endpoint.
 */
test.each([
  { case: "ordinary flexion", lower: 0 },
  { case: "a narrow closed interval", lower: 54.6657518895425 },
])("turns a reachable shoulder only until it admits $case", ({ lower: minimum }): void => {
  const target: IAutoMovieVector3 = { x: 0, y: -1.5, z: -1 };
  const input: IQuadrupedForeAttachment = {
    joint: {
      pivot: { x: 0, y: 1, z: 0 },
      glenoid: { x: 0, y: 0, z: 0 },
    },
    target,
    height: 0,
    reach: { minimum: 0, maximum: 2 },
    margin: 256 * Number.EPSILON,
    upper: { x: 0, y: -1, z: 0 },
    lowerLength: 1,
    flexion: { min: minimum, max: 54.66575188954288 },
  };
  assert.equal(
    leastQuadrupedScapula(input.joint, target, input.reach, 0, input.margin),
    0,
  );
  const fitted: IQuadrupedForeSolution | undefined =
    solveQuadrupedForeAttachment(input, fit);
  assert.ok(fitted !== undefined);
  assert.ok(Math.abs((fitted.turn * 180) / Math.PI - 5) < 1e-9);
  const [shoulder, elbow, , , endpoint] = fitted.points;
  assert.deepEqual(endpoint, target);
  const flexion: number =
    ((Math.atan2(shoulder!.z - elbow!.z, shoulder!.y - elbow!.y) -
      fitted.turn) * 180) / Math.PI;
  assert.ok(flexion >= minimum && flexion <= 54.66575188954288);
  assert.ok(Math.abs(Math.hypot(elbow!.y - shoulder!.y, elbow!.z - shoulder!.z) - 1) < 1e-12);
  assert.ok(Math.abs(Math.hypot(elbow!.y - target.y, elbow!.z - target.z) - 1) < 1e-12);

  /** Intersect two unit circles from their midpoint and perpendicular offset. */
  function fit(root: IAutoMovieVector3): readonly IAutoMovieVector3[] | undefined {
    const dy: number = target.y - root.y;
    const dz: number = target.z - root.z;
    const span: number = Math.hypot(dy, dz);
    if (span === 0 || span > 2) return undefined;
    const height: number = Math.sqrt(1 - (span / 2) ** 2) / span;
    const elbow: IAutoMovieVector3 = {
      x: 0,
      y: root.y + dy / 2 - dz * height,
      z: root.z + dz / 2 + dy * height,
    };
    const lower: IAutoMovieVector3[] = [1 / 3, 2 / 3].map(
      (share: number): IAutoMovieVector3 => ({
        x: 0,
        y: elbow.y + share * (target.y - elbow.y),
        z: elbow.z + share * (target.z - elbow.z),
      }),
    );
    return [
      root,
      elbow,
      ...lower,
      target,
    ];
  }
});
