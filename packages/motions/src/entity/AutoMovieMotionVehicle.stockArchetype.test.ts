import { AutoMovieArchetypeDoubleScull } from "@automovie/archetypes";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreMotionTrajectoryPlanner,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type { IAutoMovieEntity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionVehicle } from "./AutoMovieMotionVehicle";
import { requireArchetypeFixture } from "../internal/test/requireArchetypeFixture";

/**
 * @evidence contracts/development/testing.md#behavioral-verification Uses the stock vehicle binding to read the seats, fixed footplates and actual blade corners.
 * @evidence contracts/development/testing.md#independent-expectations The rail has 0.48 m travel, and the measured 0.44 by 0.22 m blade reaches the level water through the drive and the authored clearance on recovery.
 */
test("the double scull moves both seats on its stroke while the footplates remain fixed", (): void => {
  const model = requireArchetypeFixture(AutoMovieArchetypeDoubleScull.create());
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(model);
  const clearance: number = 0.1;
  const vehicle = requireArchetypeFixture(AutoMovieArchetypeDoubleScull.vehicle(model, {
    stroke: 2, driveEnd: 0.7, recoveryStart: 0.25, bladeClearance: clearance,
  }));
  const course = AutoMovieCoreMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 4 }],
    cruise: 1,
    startSpeed: 1,
    endSpeed: 1,
  });
  if (!course.success) assert.fail(course.errors[0]!.reason);
  const result = AutoMovieMotionVehicle.drive({ entity, vehicle, trajectory: course.value });
  if (!result.success) assert.fail(result.errors[0]!.reason);
  const plan = result.value;
  // At 30 strokes per minute Kleshnev's 0.84 r + 25.1 percent is 50.3% of 2 s.
  const extraction: number = 1.006;
  const recovery: number = 2 - extraction;
  assert.ok(plan.instants.some(({ name, time }) => name === "extract0" && Math.abs(time - extraction) < 1e-12));
  assert.ok(plan.instants.some(({ name, time }) => name === "catch1" && Math.abs(time - 2) < 1e-12));
  const prepared = AutoMovieCoreEntity.prepare(entity);
  const origin = prepared.pose(plan.pose(0));
  for (const [time, extension] of [[0.35 * extraction, 0.24], [0.7 * extraction, 0.48], [extraction + 0.25 * recovery, 0.48], [extraction + 0.625 * recovery, 0.24], [2, 0]] as const) {
    const sample = plan.pose(time);
    const posed = prepared.pose(sample);
    for (const station of ["bow", "stroke"] as const) {
      const slide = `${station}Slide` as const;
      assert.ok(Math.abs(posed.links[slide]!.position.z - origin.links[slide]!.position.z - time - extension) <= 1e-9);
      const foot = `${station}LeftFoot` as const;
      assert.ok(Math.abs(posed.sites[foot]!.position.z - origin.sites[foot]!.position.z - time) <= 1e-9);
    }
  }
  for (const side of ["Left", "Right"] as const) {
    const site = `bow${side}BladeTip` as const;
    const blade = (time: number) => prepared.pose(plan.pose(time)).sites[site]!;
    const halfHeight = (tip: ReturnType<typeof blade>): number => 0.11 * Math.abs(
      AutoMovieCoreQuaternion.rotateVector(tip.rotation, { x: 0, y: 0, z: 1 }).y,
    );
    const atCatch = blade(0);
    assert.ok(Math.abs(atCatch.position.y - halfHeight(atCatch)) <= 1e-9);
    const working = blade(extraction / 2);
    const loom = AutoMovieCoreQuaternion.rotateVector(working.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(working.position.y - 0.44 * loom.y + halfHeight(working)) <= 1e-9);
    const recovered = blade(extraction + recovery / 2);
    assert.ok(Math.abs(recovered.position.y - halfHeight(recovered) - clearance) <= 1e-9);
  }
});
