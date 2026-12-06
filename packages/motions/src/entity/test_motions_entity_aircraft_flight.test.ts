import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { IAutoMovieEntity } from "@automovie/interface";
import { AutoMovieMotionAircraft } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/** A rigid fixed-wing model with the course reference point at its origin. */
const AIRCRAFT: IAutoMovieEntity<"body"> = {
  id: "aircraft",
  profile: null,
  rig: {
    id: "aircraft-rig",
    bones: [
      {
        bone: "body",
        parent: null,
        joint: { type: "fixed" },
        rest: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  },
  bodies: [],
  sites: [],
  slots: [],
  effectors: [],
};

/**
 * Pins fixed-wing entity cues and held poses on the film clock.
 *
 * Scenarios:
 *
 * 1. A takeoff starting at second 4 reaches rotation at 9 and lift-off at 11.
 * 2. An approach starts its flare at second 20 and cues touchdown at the runway.
 * 3. A glide, roll and loop publish leg starts at seconds 4, 6 and 9.
 * 4. Endpoint poses hold outside the flight and an empty course refuses.
 * 5. A banked pass keeps a prepared trajectory's clock and bank refusal.
 */
export function test_motions_entity_aircraft_flight(): void {
  const course: AutoMovieMotionAircraft.IFlight<"body">["course"] = {
    start: {
      position: { x: 0, y: 2, z: 0 },
      heading: 0,
      climb: 0,
      speed: 0,
      time: 4,
    },
    acceleration: 4,
    deceleration: 4,
    legs: [
      {
        type: "takeoff",
        rotate: 20,
        pitch: 8,
        duration: 2,
        climb: 10,
        speed: 24,
        height: 6,
      },
    ],
  };
  const takeoff = AutoMovieMotionAircraft.flight({ entity: AIRCRAFT, course });
  if (!takeoff.success) throw new Error(takeoff.fix);
  const plan = takeoff.value;
  TestValidator.equals(
    "takeoff cue names",
    plan.instants.map(({ name }): string => name),
    ["leg1Start", "rotate", "liftoff"],
  );
  TestValidator.predicate(
    "takeoff publishes film times for the authored ground roll and rotation",
    nclose(plan.start, 4) &&
      nclose(plan.instants[0]!.time, 4) &&
      nclose(plan.instants[1]!.time, 9) &&
      nclose(plan.instants[2]!.time, 11),
  );
  const rotation = plan.pose(10).root;
  const held = plan.pose(plan.end + 1);
  TestValidator.predicate(
    "root and rates use the same film second and out-of-order reads replay",
    plan.entity === AIRCRAFT &&
      vclose(plan.pose(3).root.position, course.start.position) &&
      vclose(held.root.position, plan.pose(plan.end).root.position) &&
      qclose(held.root.rotation, plan.pose(plan.end).root.rotation) &&
      qclose(rotation.rotation, plan.rate(10)!.transform.rotation) &&
      vclose(rotation.position, plan.pose(10).root.position),
  );
  TestValidator.equals("fixed-wing joints stay at rest", held.travels, {});

  const landing = AutoMovieMotionAircraft.flight({
    entity: AIRCRAFT,
    course: {
      ...course,
      start: {
        ...course.start,
        position: { x: 0, y: 7, z: 0 },
        climb: -6,
        speed: 20,
        time: 20,
      },
      legs: [
        {
          type: "flare",
          ground: 2,
          height: 5,
          descent: 6,
          sink: 0.5,
          pitch: 8,
          touchdown: 20,
          speed: 0,
        },
      ],
    },
  });
  if (!landing.success) throw new Error(landing.fix);
  const { instants, end, pose } = landing.value;
  TestValidator.equals(
    "landing cue names",
    instants.map(({ name }): string => name),
    ["leg1Start", "flare", "touchdown"],
  );
  TestValidator.predicate(
    "flare starts on cue and touchdown marks the start of the rollout",
    nclose(instants[1]!.time, 20) &&
      nclose(pose(instants[2]!.time).root.position.y, 2) &&
      nclose(end - instants[2]!.time, 5),
  );

  const display = AutoMovieMotionAircraft.flight({
    entity: AIRCRAFT,
    course: {
      ...course,
      start: {
        ...course.start,
        position: { x: 0, y: 80, z: 0 },
        climb: -6,
        speed: 20,
      },
      legs: [
        { type: "climb", length: 40, angle: -6, speed: 20 },
        { type: "roll", length: 60, angle: 360 },
        { type: "loop", radius: 40, angle: 360, speed: 20 },
      ],
    },
  });
  if (!display.success) throw new Error(display.fix);
  const starts: readonly number[] = [4, 6, 9];
  TestValidator.predicate(
    "leg cues keep the glide, roll and loop in the authored order",
    display.value.instants.length === starts.length &&
      display.value.instants.every(
        ({ name, time }, index): boolean =>
          name === `leg${index + 1}Start` && nclose(time, starts[index]!),
      ),
  );
  const empty = AutoMovieMotionAircraft.flight({
    entity: AIRCRAFT,
    course: { ...course, legs: [] },
  });
  TestValidator.predicate(
    "the course's missing-leg refusal is forwarded",
    !empty.success && empty.type === "legs" && empty.axis === "legs",
  );
  bankedPass();
}

/** Bind a timed pass and keep the owning kernel's bank admission. */
function bankedPass(): void {
  const route = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    cruise: 10,
    startSpeed: 10,
    endSpeed: 10,
    legs: [{ kind: "turn", radius: 10, angle: 90 }],
  });
  if (!route.success) throw new Error(route.reason);
  const flight = AutoMovieMotionAircraft.along({
    entity: AIRCRAFT,
    plan: route.plan,
  });
  if (!flight.success) throw new Error(flight.fix);
  const plan = flight.value;
  const instants = route.plan.instants;
  const tight = AutoMovieMotionAircraft.along({
    entity: AIRCRAFT,
    plan: route.plan,
    bank: 1,
  });
  TestValidator.predicate(
    "the pass keeps the trajectory's film clock and cues",
    nclose(plan.start, route.plan.knots[0]!) &&
      nclose(plan.end, route.plan.end) &&
      plan.instants.length === instants.length &&
      plan.instants.every(
        ({ name, time }, index): boolean =>
          name === instants[index]!.label && nclose(time, instants[index]!.time),
      ),
  );
  TestValidator.predicate(
    "the pass forwards the bank limit refusal",
    !tight.success &&
      tight.type === "bank" &&
      tight.axis === "plan" &&
      nclose(tight.feasible?.maximum ?? Infinity, 1),
  );
}
