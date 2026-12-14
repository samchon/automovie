import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { prepareHumanFitBalanceVelocities } from "./prepareHumanFitBalanceVelocities";

describe("prepareHumanFitBalanceVelocities", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const segments = body.massModel.segments;
  // Each segment's bone at its own deterministic place, unrotated.
  const bones: IAutoMovieResolvedBone[] = [];
  segments.forEach((s, i: number): void => {
    bones[AutoMovieCoreBoneIndex[s.bone]] = {
      bone: s.bone,
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x: 0.01 * i, y: 0.05 * i, z: -0.02 * i },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  });
  function close(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
    return Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.y - b.y) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;
  }

  test("moves the centre of mass at a translation's own velocity", () => {
    const motion: IAutoMovieMotionHumanJacobian.IMotion = {
      linear: { x: 1, y: -2, z: 0.5 },
      angular: { x: 0, y: 0, z: 0 },
      moves: null,
    };
    const [v] = prepareHumanFitBalanceVelocities(body, [null])(bones, [motion]);
    assert.ok(close(v!, motion.linear));
  });

  test("turns the centre of mass about the origin at a rotation's rate", () => {
    // The centre found by hand from the segments' masses and placed points.
    let total: number = 0;
    const c: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    segments.forEach((s, i: number): void => {
      total += s.mass;
      c.x += s.mass * (0.01 * i + s.point.x);
      c.y += s.mass * (0.05 * i + s.point.y);
      c.z += s.mass * (-0.02 * i + s.point.z);
    });
    c.x /= total;
    c.y /= total;
    c.z /= total;
    const [v] = prepareHumanFitBalanceVelocities(body, [null])(bones, [
      { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 1, z: 0 }, moves: null },
    ]);
    // (0, 1, 0) × c = (c.z, 0, -c.x).
    assert.ok(close(v!, { x: c.z, y: 0, z: -c.x }));
  });

  test("counts only the mass of the bones a motion moves", () => {
    const moved = segments[0]!;
    const [v] = prepareHumanFitBalanceVelocities(body, [[moved.bone]])(bones, [
      { linear: { x: 1, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: [moved.bone] },
    ]);
    assert.ok(close(v!, { x: moved.mass / body.massModel.mass, y: 0, z: 0 }));
  });

  test("keeps empty, partial and whole-body columns in motion order", () => {
    const moved: typeof segments[number] = segments[0]!;
    const linear: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const angular: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const velocities: IAutoMovieVector3[] = prepareHumanFitBalanceVelocities(
      body, [[], [moved.bone], null],
    )(bones, [
      { linear, angular, moves: [] },
      { linear, angular, moves: [moved.bone] },
      { linear, angular, moves: null },
    ]);
    assert.deepEqual(velocities[0], angular);
    assert.ok(close(velocities[1]!, { x: 0, y: moved.mass / body.massModel.mass, z: 0 }));
    assert.ok(close(velocities[2]!, linear));
  });

  test("returns no column without motions", () => {
    assert.deepEqual(prepareHumanFitBalanceVelocities(body, [])(bones, []), []);
  });
});
