import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkDelayed } from "./walkDelayed";

/** Rounding of one share's division, unitless. */
const ROUNDING: number = 1e-12;

/** A 2 s plan with events at 0 and 1 s and a plant ending at half its length. */
const PLAN: IAutoMovieMotionHumanActionPlan = {
  end: 2,
  events: [
    { name: "begin", time: 0 },
    { name: "middle", time: 1 },
  ],
  contacts: [
    {
      part: "leftFoot",
      kind: "plant",
      start: 0,
      end: 0.5,
      support: { kind: "ground" },
    },
  ],
  contact: "middle",
  posture: (seconds: number): IAutoMovieMotionHumanPosture => ({
    root: { x: seconds, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  }),
};

describe("walkDelayed", () => {
  // Delayed by 1 s, the plan lasts 3 s.
  const delayed: IAutoMovieMotionHumanActionPlan = walkDelayed(PLAN, 1);

  test("lengthens the plan by the wait and departs at its end", () => {
    assert.equal(delayed.end, 3);
    assert.equal(delayed.events[0]!.name, "depart");
    assert.ok(Math.abs(delayed.events[0]!.time - 1) <= ROUNDING);
  });

  test("shifts every event by the wait", () => {
    assert.equal(delayed.events[1]!.name, "begin");
    assert.ok(Math.abs(delayed.events[1]!.time - 1) <= ROUNDING);
    assert.ok(Math.abs(delayed.events[2]!.time - 2) <= ROUNDING);
  });

  test("keeps a window open from the start and moves its end onto the longer clock", () => {
    // The end at half the 2 s plan, 1 s, becomes (1 + 1) / 3 of the delayed plan.
    assert.equal(delayed.contacts[0]!.start, 0);
    assert.ok(Math.abs(delayed.contacts[0]!.end - 2 / 3) <= ROUNDING);
  });

  test("keeps the contact event's name and moves it with its event", () => {
    assert.equal(delayed.contact, "middle");
    const contact = delayed.events.find((event) => event.name === "middle")!;
    assert.ok(Math.abs(contact.time - 2) <= ROUNDING);
  });

  test("reads the plan's start inside the wait and the plan a wait earlier after it", () => {
    assert.equal(delayed.posture(0.5).root.x, 0);
    assert.ok(Math.abs(delayed.posture(2.5).root.x - 1.5) <= ROUNDING);
  });
});
