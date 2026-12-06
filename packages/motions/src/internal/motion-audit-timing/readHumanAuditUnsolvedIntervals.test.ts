import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSimulation,
  IAutoMoviePhysicalOwnershipEvent,
} from "@automovie/interface";

import { PhysicalFixtures } from "../../../../../test/src/support/engine/PhysicalFixtures";
import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { readHumanAuditUnsolvedIntervals } from "./readHumanAuditUnsolvedIntervals";

function simulation(
  human: IAutoMovieMotionHumanBody,
  windowStart: number,
  duration: number,
  ownership: IAutoMoviePhysicalOwnershipEvent[],
): IAutoMovieMotionHumanSimulation {
  return {
    window: { start: windowStart, end: windowStart + duration, subjects: ["a"] },
    mode: { kind: "simulated" },
    simulation: {
      input: {
        duration,
        rate: 120,
        gravity: { x: 0, y: -9.81, z: 0 },
        floor: 0,
        floorBounds: { min: { x: -10, z: -10 }, max: { x: 10, z: 10 }, thickness: 0.2 },
        bodies: [PhysicalFixtures.body("a", human.profile, duration)],
        impulses: [],
        checkpointEvery: 120,
        yieldEvery: 120,
        maximumSteps: 1200,
        maximumSegments: 128,
      },
      cache: {
        protocol: "test",
        frames: [],
        checkpoints: [],
        controllerCheckpoints: [],
        ownership,
        supportWrenches: [],
        balanceCheckpoints: [],
        recovery: {},
        contacts: [],
        impulses: [],
        identity: "test-digest",
        rate: 120,
        end: duration,
        at: () => ({ time: 0, bodies: {}, segments: {} }),
        ownershipAt: () => "authored",
      },
      recomputedSteps: 0,
      tracking: [],
      trackingAt: () => [],
    },
  };
}

describe("readHumanAuditUnsolvedIntervals", () => {
  test("subtracts only windows where the solver owns a foot or toe segment", async () => {
    const human = await humanFixtureBody("m-average");
    const armOnly = simulation(human, 0.5, 1.0, [
      { body: "a", bone: "rightHand", time: 0, kind: "dynamic" },
      { body: "a", bone: "rightHand", time: 0.8, kind: "authored" },
    ]);
    const footWindow = simulation(human, 1.0, 2.0, [
      { body: "a", bone: "leftToes", time: 0.5, kind: "dynamic" },
      { body: "a", bone: "leftToes", time: 1.5, kind: "authored" },
    ]);

    const remaining = readHumanAuditUnsolvedIntervals(
      [armOnly, footWindow],
      "a",
      0,
      4,
    );
    assert.deepEqual(remaining, [
      { start: 0, end: 1.5 },
      { start: 2.5, end: 4 },
    ]);
  });
});
