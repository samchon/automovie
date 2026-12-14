import { AutoMovieArchetypeBird } from "@automovie/archetypes";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionTrajectoryPlanner,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionBird } from "./AutoMovieMotionBird";
import { requireArchetypeFixture } from "../internal/test/requireArchetypeFixture";

/**
 * Pin that the bird flight law drives the stock bird archetype's own hinges.
 *
 * The entity is the archetype's model as the engine lowers it, with no rig of
 * the test's own. A bounding flap binds both shoulders and both wrist folds:
 * the law admits the rig, the shoulders swing the authored stroke, the posed
 * wrists fall at the stroke's bottom, and the hands tuck in the bound's pause.
 */
test("the bird flight law flaps and bounds the stock bird archetype on its own hinges", (): void => {
  const bird = requireArchetypeFixture(AutoMovieArchetypeBird.create());
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(bird);
  // Pennycuick (1990): a 0.647 m pigeon wing pair spans 0.064 m^2; the area
  // scales with the drawn span squared at the same shape.
  const span: number = bird.dimensions.span ?? Number.NaN;
  const result: AutoMovieMotionBird.IFlightResult<string> = AutoMovieMotionBird.flight({
    entity,
    wings: {
      mode: "flapBound",
      mass: bird.dimensions.mass ?? Number.NaN,
      span,
      area: 0.064 * (span / 0.647) ** 2,
      frequency: 2,
      amplitude: 80,
      duty: 0.5,
      shoulders: { left: "leftShoulder", right: "rightShoulder" },
      folds: {
        left: { link: "leftWrist", folded: 60 },
        right: { link: "rightWrist", folded: 60 },
      },
    },
    course: {
      start: { time: 10, position: { x: 0, y: 3, z: 0 }, heading: 0, climb: 0, speed: 4 },
      legs: [{ type: "climb", length: 5.5, angle: 0, speed: 4 }],
      acceleration: 2,
      deceleration: 2,
    },
  });
  if (!result.success) assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  const plan: IAutoMovieMotionEntityPlan<string> = result.value;

  // A 2 Hz stroke from 10 s bottoms a quarter second later, each shoulder
  // half the 80 degree amplitude down.
  const bottom: IAutoMovieMotionPose<string> = plan.pose(10.25);
  for (const side of ["left", "right"] as const)
    assert.ok(
      Math.abs((bottom.travels[`${side}Shoulder`] ?? 0) + 40) <= 1e-9,
      `${side} shoulder at the bottom: ${bottom.travels[`${side}Shoulder`]}`,
    );
  const prepared = AutoMovieCoreEntity.prepare(entity);
  const root = bottom.root;
  const rest = prepared.pose({ root, links: {}, travels: {} }).links;
  const low = prepared.pose(bottom).links;
  for (const side of ["left", "right"] as const)
    assert.ok(
      low[`${side}Wrist`]!.position.y < rest[`${side}Wrist`]!.position.y - 0.03,
      `${side} wrist falls at the bottom`,
    );
  // In the bound's pause the hands are tucked on their folds.
  const pause: IAutoMovieMotionPose<string> = plan.pose(10.75);
  for (const side of ["left", "right"] as const)
    assert.ok(
      Math.abs((pause.travels[`${side}Wrist`] ?? 0) - 60) <= 1e-9,
      `${side} wrist tucked in the pause: ${pause.travels[`${side}Wrist`]}`,
    );
});

/**
 * The ground walk reads the stock pigeon's heel-strike clock and toe sole.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Plans the same stock bird walk at the origin and on a translated course, then reads its displayed soles during stance.
 * @evidence contracts/development/testing.md#independent-expectations A horizontal translation leaves lift before landing and preserves the ground height and stance slip at each sole.
 */
test.each([0, -0.12])("the stock pigeon plants each foot with course origin z=%s", (z: number): void => {
  const entity: IAutoMovieEntity = AutoMovieArchetypeBird.entity(
    requireArchetypeFixture(AutoMovieArchetypeBird.create()),
  );
  const prepared: IAutoMovieEntity.IPrepared<string> = AutoMovieCoreEntity.prepare(entity);
  const rest = prepared.pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    links: {},
    travels: {},
  });
  const knee: number = rest.links.leftKnee!.position.y;
  const speed: number = 0.15;
  const course = AutoMovieCoreMotionTrajectoryPlanner.plan({
    start: { x: 0, z, heading: 0 },
    legs: [{ kind: "straight", length: 0.24 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
  if (!course.success) assert.fail(course.errors[0]!.reason);
  const walk = AutoMovieMotionBird.walk({
    entity,
    trajectory: course.value,
    body: { withers: knee, hip: knee },
    reference: knee,
    gait: {
      rows: [{ speed, stride: 0.4, deviation: 0, stance: 0.25 }],
      bob: 0,
      nod: { range: 0, timing: "bob" },
      fold: { legs: 0 },
      lift: { legs: 0.1 },
    },
  });
  if (!walk.success)
    assert.fail(
      walk.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n"),
    );
  const { plan, footfalls } = walk.value;
  for (const side of ["left", "right"] as const) {
    const foot = `${side}Foot` as const;
    const link = entity.effectors.find(({ id }) => id === foot);
    assert.deepEqual(link?.chain, [`${side}Knee`, `${side}Hock`, foot]);
    const stance = footfalls.stances.find(
      ({ effector, start, end }) =>
        effector === foot && start >= plan.start && end <= plan.end,
    );
    assert.ok(stance);
    const read = (t: number): IAutoMovieVector3 =>
      prepared.pose(plan.pose(t)).effectors[foot]!.position;
    const span: number = stance.end - stance.start;
    const first: IAutoMovieVector3 = read(stance.start + 0.25 * span);
    const last: IAutoMovieVector3 = read(stance.start + 0.75 * span);
    assert.ok(Math.abs(first.y) <= AutoMovieCoreFilmTolerance.RIGID);
    assert.ok(AutoMovieCoreVector3.distance(first, last) <= AutoMovieCoreFilmTolerance.SLIP);
  }
});
