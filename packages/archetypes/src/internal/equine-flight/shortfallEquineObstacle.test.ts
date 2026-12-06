import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { archetypeTrajectoryPlan } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeTrajectoryPlan";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineObstacleSample } from "./IEquineObstacleSample";
import { shortfallEquineObstacle } from "./shortfallEquineObstacle";

const G: number = 9.80665;

/** A leg along +Z from the origin at 5 m/s. */
const PLAN: AutoMovieArchetypeTrajectory.IPlan = archetypeTrajectoryPlan(
  (seconds: number) => ({ x: 0, y: 0, z: 5 * seconds }),
  () => 0,
  3,
  5,
);

/** A 0.1 m ball at a fixed model height, ridden with the root, beside a floor plane. */
function sampler(height: number): (seconds: number) => IEquineObstacleSample {
  const ball: IAutoMovieModelPart = {
    id: "ball",
    name: null,
    material: null,
    attachedBone: null,
    geometry: { type: "primitive", shape: { type: "sphere", radius: 0.1 } },
    transform: {
      translation: { x: 0, y: height, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const floor: IAutoMovieModelPart = {
    id: "floor",
    name: null,
    material: null,
    attachedBone: null,
    geometry: { type: "primitive", shape: { type: "plane", width: 4, depth: 4 } },
    transform: null,
  };
  return (seconds: number): IEquineObstacleSample => ({
    parts: [floor, ball],
    placement: PLAN.at(seconds).placement,
  });
}

describe("shortfallEquineObstacle", (): void => {
  // The rail spans 5.01 to 5.21 m; the ball's 0.2 m covers it from about 0.985 s to 1.06 s.
  const rail = [{ from: 5.01, to: 5.21, top: 1 }];

  test("asks a short part's height over the earliest sampled fall it crosses with", (): void => {
    // Lowest 0.9 m under a 1.1 m need: short 0.2 m at 0.085 s after takeoff.
    const extra: number = shortfallEquineObstacle(PLAN, 0, rail, 0.1, 0.9, 1.2, sampler(1));
    assert.ok(Math.abs(extra - 0.2 / ((G / 2) * 0.085)) < 1e-9);
  });

  test("returns the tightest surplus as a negative change at the latest crossing sample", (): void => {
    // Lowest 1.4 m: 0.3 m of surplus, read at the last crossing sample 0.16 s after takeoff.
    const extra: number = shortfallEquineObstacle(PLAN, 0, rail, 0.1, 0.9, 1.2, sampler(1.5));
    assert.ok(Math.abs(extra - -0.3 / ((G / 2) * 0.16)) < 1e-9);
  });

  test("reads zero when no part passes over an obstacle in the flight", (): void => {
    assert.equal(shortfallEquineObstacle(PLAN, 0, [{ from: 12, to: 12.2, top: 1 }], 0.1, 0.9, 1.2, sampler(1)), 0);
    assert.equal(shortfallEquineObstacle(PLAN, 0, rail, 0.1, 0.9, 0.98, sampler(1)), 0);
  });
});
