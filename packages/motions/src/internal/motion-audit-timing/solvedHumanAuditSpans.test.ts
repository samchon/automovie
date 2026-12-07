import type {
  IAutoMovieContactReceipt,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSimulation,
  IAutoMoviePhysicalOwnershipEvent,
} from "@automovie/interface";

import { PhysicalFixtures } from "../../../../../test/src/support/engine/PhysicalFixtures";
import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { solvedHumanAuditSpans } from "./solvedHumanAuditSpans";

function plant(part: "leftFoot" | "rightFoot"): IAutoMovieMotionHumanContactWindow {
  return { part, kind: "plant", start: 0, end: 1, support: { kind: "ground" } };
}

function simWithContacts(
  human: IAutoMovieMotionHumanBody,
  windowStart: number,
  duration: number,
  ownership: IAutoMoviePhysicalOwnershipEvent[],
  contacts: IAutoMovieContactReceipt[],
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

describe("solvedHumanAuditSpans", () => {
  test("replaces solver-owned authored contacts with floor and prop contact receipts", async () => {
    const human = await humanFixtureBody("m-average");
    const span: IAutoMovieMotionHumanAuditMotion.ISpan = {
      name: "stand",
      offset: 0,
      entryTime: 0,
      end: 4,
      plan: { end: 4, contacts: [plant("leftFoot"), plant("rightFoot")] },
    };
    const record = simWithContacts(
      human,
      1,
      2,
      [
        { body: "a", bone: "leftFoot", time: 0, kind: "dynamic" },
        { body: "a", bone: "leftFoot", time: 2, kind: "authored" },
      ],
      [
        {
          id: "c1",
          source: "solver",
          start: 0.5,
          end: 1.5,
          a: { body: "floor", bone: "floor", shape: "top", material: "ground" },
          b: { body: "a", bone: "leftFoot", shape: "sole", material: "skin" },
          point: { x: 0, y: 0, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          impulse: 12,
          separation: -0.0001,
          compression: 0.0001,
        },
        {
          id: "c2",
          source: "solver",
          start: 1.5,
          end: 2.0,
          a: { body: "a", bone: "leftFoot", shape: "sole", material: "skin" },
          b: { body: "prop:crate", bone: "crate", shape: "box", material: "wood" },
          point: { x: 0, y: 0.2, z: 0 },
          normal: { x: 0, y: -1, z: 0 },
          impulse: 8,
          separation: -0.0001,
          compression: 0.0001,
        },
      ],
    );

    const pieces = solvedHumanAuditSpans([span], "a", human, [record]);
    assert.equal(pieces.length, 3);
    assert.deepEqual(pieces[1]!.plan.contacts, [
      plant("rightFoot"),
      {
        part: "leftFoot",
        kind: "bear",
        start: 1.5 / 4,
        end: 2.5 / 4,
        support: { kind: "ground" },
      },
      {
        part: "leftFoot",
        kind: "bear",
        start: 2.5 / 4,
        end: 3.0 / 4,
        support: { kind: "prop", subject: "crate" },
      },
    ]);
  });
});
