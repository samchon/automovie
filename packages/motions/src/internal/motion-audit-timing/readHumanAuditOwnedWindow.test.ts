import type {
  IAutoMovieContactReceipt,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSimulation,
  IAutoMoviePhysicalOwnershipEvent,
} from "@automovie/interface";

import { PhysicalFixtures } from "../../../../../test/src/support/engine/PhysicalFixtures";
import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { readHumanAuditOwnedWindow } from "./readHumanAuditOwnedWindow";

function simulationRecord(
  human: IAutoMovieMotionHumanBody,
  windowStart: number,
  duration: number,
  ownership: IAutoMoviePhysicalOwnershipEvent[],
  contacts: IAutoMovieContactReceipt[] = [],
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
        contacts,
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

describe("readHumanAuditOwnedWindow", () => {
  test("returns null when the subject is absent or remains purely authored", async () => {
    const human = await humanFixtureBody("m-average");
    const authoredOnly = simulationRecord(human, 2, 1, [
      { body: "a", bone: "hips", time: 0, kind: "authored" },
    ]);
    assert.equal(readHumanAuditOwnedWindow(authoredOnly, "b"), null);
    assert.equal(readHumanAuditOwnedWindow(authoredOnly, "a"), null);
  });

  test("offsets take and hand-back instants by window.start, maps bone parts, and flags root ownership", async () => {
    const human = await humanFixtureBody("m-average");
    const withHandBack = simulationRecord(human, 3, 2, [
      { body: "a", bone: "leftFoot", time: 0.25, kind: "dynamic" },
      { body: "a", bone: "leftToes", time: 0.5, kind: "return" },
      { body: "a", bone: "leftFoot", time: 1.25, kind: "authored" },
    ]);
    const window1 = readHumanAuditOwnedWindow(withHandBack, "a")!;
    assert.equal(window1.start, 3.25);
    assert.equal(window1.end, 4.25);
    assert.equal(window1.root, false);
    assert.equal(
      window1.segments.find((s) => s.bone === "hips")?.part,
      "seat",
    );
    assert.equal(
      window1.segments.find((s) => s.bone === "leftToes")?.part,
      "leftFoot",
    );
    assert.equal(
      window1.segments.find((s) => s.bone === "leftFoot")?.taken,
      true,
    );

    const openEndedRoot = simulationRecord(human, 1, 1.5, [
      { body: "a", bone: "hips", time: 0.2, kind: "dynamic" },
    ]);
    const window2 = readHumanAuditOwnedWindow(openEndedRoot, "a")!;
    assert.equal(window2.start, 1.2);
    assert.equal(window2.end, 2.5);
    assert.equal(window2.root, true);
  });
});
