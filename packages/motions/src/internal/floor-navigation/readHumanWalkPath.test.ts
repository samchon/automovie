import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineNavigationMesh } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanLocomotion } from "../../locomotion/AutoMovieMotionHumanLocomotion";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { readHumanWalkPath } from "./readHumanWalkPath";

function flatFloorMesh(): AutoMovieEngineNavigationMesh.IPrepared {
  const points: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 10, y: 0, z: 0 },
    { x: 10, y: 0, z: 10 },
    { x: 0, y: 0, z: 10 },
  ];
  const result = AutoMovieEngineNavigationMesh.prepare({
    area: {
      outer: {
        points,
        plan: points.map((p: IAutoMovieVector3) => ({ x: p.x, y: p.z })),
        doubleArea: 200,
      },
      holes: [],
    },
    radius: 0.3,
    height: 1.7,
  });
  if (!result.success) throw new Error("expected valid flat floor mesh");
  return result.value;
}

describe("readHumanWalkPath", () => {
  test("omits the starting waypoint and returns the remaining continuous floor waypoints", () => {
    const mesh = flatFloorMesh();
    const from: IAutoMovieVector3 = { x: 1, y: 0, z: 1 };
    const to: IAutoMovieVector3 = { x: 7, y: 0, z: 8 };
    const path = readHumanWalkPath({ mesh, from, to });
    assert.ok(path.length >= 1);
    assert.ok(vclose(path.at(-1)!, to, 1e-6));
  });

  test("refuses a zero-length route or a destination off the navigation mesh", () => {
    const mesh = flatFloorMesh();
    assert.throws(
      () =>
        readHumanWalkPath({
          mesh,
          from: { x: 2, y: 0, z: 2 },
          to: { x: 2, y: 0, z: 2 },
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "path",
    );
    assert.throws(
      () =>
        readHumanWalkPath({
          mesh,
          from: { x: 2, y: 0, z: 2 },
          to: { x: 50, y: 0, z: 50 },
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.kind === "reach",
    );
  });

  /**
   * @evidence contracts/development/testing.md#behavioral-verification Stage a public navigated action whose two authored endpoints both miss the fixed mesh.
   * @evidence contracts/development/testing.md#independent-expectations The mesh runs from zero to ten metres. Neither a negative start nor a fifty-metre destination belongs to it; both findings survive and the original standing performer supplies playback.
   */
  test("performance reports both rejected endpoints and keeps the standing entry", async () => {
    const body = await humanFixtureBody("m-average");
    const subject: string = "walker";
    const mesh = flatFloorMesh();
    const composition = AutoMovieMotionHumanChain.subject(subject).play({
      name: "navigate", template: AutoMovieMotionHumanLocomotion.navigate,
      params: { mesh, from: { x: -2, y: 0, z: 2 }, to: { x: 50, y: 0, z: 50 }, seconds: 2 },
    }).node;
    const take = AutoMovieMotionHumanPerformance.prepare({
      seed: "both invalid route endpoints",
      performers: [{
        subject, body, at: { x: 2, y: 0, z: 2 }, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      composition,
    });
    if (take.success) assert.fail("neither endpoint is walkable");
    assert.deepEqual(take.errors.map(({ kind, axis, performer }) => [kind, axis, performer]), [
      ["reach", "from", subject],
      ["reach", "to", subject],
    ]);
    const read = take.value.pose(subject);
    assert.ok(Object.values(read(0).root!.translation).every(Number.isFinite));
    assert.deepEqual(read(2), read(0));
  });
});
