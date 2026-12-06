import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { IAutoMovieEntity } from "@automovie/interface";
import type { AutoMovieMotionAircraft } from "../../../entity/AutoMovieMotionAircraft";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { flight as aircraftFlight } from "./flight";
import { along as aircraftAlong } from "./along";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

/** Assert a condition, naming the check. */
function predicate(title: string, condition: boolean): void {
  assert.ok(condition, title);
}

/** Assert deep equality, naming the check. */
function equals<T>(title: string, actual: T, expected: T): void {
  assert.deepEqual(actual, expected, title);
}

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
describe("entity aircraft flight", () => {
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

  test("pins fixed-wing entity cues and held poses on the film clock", () => {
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
    const takeoff = aircraftFlight({ entity: AIRCRAFT, course });
    if (!takeoff.success) throw new Error(takeoff.fix);
    const plan = takeoff.value;
    equals(
      "takeoff cue names",
      plan.instants.map(({ name }): string => name),
      ["leg1Start", "rotate", "liftoff"],
    );
    predicate(
      "takeoff publishes film times for the authored ground roll and rotation",
      nclose(plan.start, 4) &&
        nclose(plan.instants[0]!.time, 4) &&
        nclose(plan.instants[1]!.time, 9) &&
        nclose(plan.instants[2]!.time, 11),
    );
    const rotation = plan.pose(10).root;
    const held = plan.pose(plan.end + 1);
    predicate(
      "root and rates use the same film second and out-of-order reads replay",
      plan.entity === AIRCRAFT &&
        vclose(plan.pose(3).root.position, course.start.position) &&
        vclose(held.root.position, plan.pose(plan.end).root.position) &&
        qclose(held.root.rotation, plan.pose(plan.end).root.rotation) &&
        qclose(rotation.rotation, plan.rate(10)!.transform.rotation) &&
        vclose(rotation.position, plan.pose(10).root.position),
    );
    equals("fixed-wing joints stay at rest", held.travels, {});

    const landing = aircraftFlight({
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
    equals(
      "landing cue names",
      instants.map(({ name }): string => name),
      ["leg1Start", "flare", "touchdown"],
    );
    predicate(
      "flare starts on cue and touchdown marks the start of the rollout",
      nclose(instants[1]!.time, 20) &&
        nclose(pose(instants[2]!.time).root.position.y, 2) &&
        nclose(end - instants[2]!.time, 5),
    );

    const display = aircraftFlight({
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
    predicate(
      "leg cues keep the glide, roll and loop in the authored order",
      display.value.instants.length === starts.length &&
        display.value.instants.every(
          ({ name, time }, index): boolean =>
            name === `leg${index + 1}Start` && nclose(time, starts[index]!),
        ),
    );
    const empty = aircraftFlight({
      entity: AIRCRAFT,
      course: { ...course, legs: [] },
    });
    predicate(
      "the course's missing-leg refusal is forwarded",
      !empty.success && empty.type === "legs" && empty.axis === "legs",
    );
    bankedPass();
  });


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
    const flight = aircraftAlong({
      entity: AIRCRAFT,
      plan: route.plan,
    });
    if (!flight.success) throw new Error(flight.fix);
    const plan = flight.value;
    const instants = route.plan.instants;
    const tight = aircraftAlong({
      entity: AIRCRAFT,
      plan: route.plan,
      bank: 1,
    });
    predicate(
      "the pass keeps the trajectory's film clock and cues",
      nclose(plan.start, route.plan.knots[0]!) &&
        nclose(plan.end, route.plan.end) &&
        plan.instants.length === instants.length &&
        plan.instants.every(
          ({ name, time }, index): boolean =>
            name === instants[index]!.label && nclose(time, instants[index]!.time),
        ),
    );
    predicate(
      "the pass forwards the bank limit refusal",
      !tight.success &&
        tight.type === "bank" &&
        tight.axis === "plan" &&
        nclose(tight.feasible?.maximum ?? Infinity, 1),
    );
  }
});
