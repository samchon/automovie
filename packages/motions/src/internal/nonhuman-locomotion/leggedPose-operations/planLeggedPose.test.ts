import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionTrajectoryPlanner,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionLegged } from "../../../primitives/legged/quadruped/AutoMovieMotionLegged";
import { AutoMovieMotionQuadrupedGait } from "../../../primitives/legged/quadruped/AutoMovieMotionQuadrupedGait";
import { findChannelJumps } from "../../test/motions/findChannelJumps";
import { playMovementRig } from "../../test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";

/** A reference dog trotting straight at its table's trot speed. */
function trot(length: number): IAutoMovieMotionEntityPlan {
  const dog = requireArchetypeFixture(
    AutoMovieArchetypeDog.create(AutoMovieArchetypeDog.REFERENCE, 1),
  );
  const entity = AutoMovieCoreEntity.fromModel(dog) as IAutoMovieEntity<AutoMovieQuadrupedLink>;
  const rest = AutoMovieCoreEntity.prepare(entity).pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
    links: {},
    travels: {},
  });
  const table = AutoMovieMotionQuadrupedGait.TABLES.dog;
  const speed: number = table.gaits.trot!.rows[0]!.speed;
  const route = AutoMovieCoreMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
  if (!route.success) assert.fail(route.errors[0]!.reason);
  return playMovementRig(AutoMovieMotionLegged.move({
    table,
    body: {
      withers: dog.dimensions.withersHeight!,
      hip: rest.links.leftHindFemur.position.y,
      mass: dog.properties.mass,
    },
    trajectory: route.value,
    entity,
    neck: "neck",
  }));
}

/** The turn between two joint rotations, in radians, accurate near zero. */
function turn(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const r: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    AutoMovieCoreQuaternion.inverse(a),
    b,
  );
  return 2 * Math.atan2(Math.hypot(r.x, r.y, r.z), Math.abs(r.w));
}

test("a trotting dog's leg joints turn without a jump through every stance and swing", (): void => {
  const plan: IAutoMovieMotionEntityPlan = trot(2);
  const found = findChannelJumps(
    plan.start,
    plan.end,
    Math.ceil((plan.end - plan.start) * 240),
    (t: number) => plan.pose(t).links as Readonly<Record<string, IAutoMovieQuaternion>>,
    turn,
    AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180,
  );
  assert.deepEqual(
    found,
    [],
    JSON.stringify({ start: plan.start, end: plan.end, found, instants: plan.instants }),
  );
});
