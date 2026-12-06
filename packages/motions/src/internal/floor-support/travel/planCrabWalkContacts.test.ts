import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ICrabWalkClock } from "./ICrabWalkClock";
import { planCrabWalkContacts } from "./planCrabWalkContacts";

describe("planCrabWalkContacts", () => {
  // Two cycles from the 1 s settle to the 5 s arrival of a 6 s plan, one
  // cycle every 2 s.
  const clock: ICrabWalkClock = {
    cycles: 2,
    stride: 0.15,
    end: 6,
    settled: 1,
    progress: (t: number): number => (t - 1) / 2,
    at: (cycle: number): number => 1 + 2 * cycle,
  };
  const ground = { kind: "ground" };

  test("plants an end from the settle to its first lift, between swings and after its last landing", () => {
    // The right foot swings over 2-3 s and 4-5 s.
    assert.deepEqual(planCrabWalkContacts(clock, [{ part: "rightFoot", phase: 0.5 }]), [
      { part: "rightFoot", kind: "plant", start: 1 / 6, end: 2 / 6, support: ground },
      { part: "rightFoot", kind: "plant", start: 3 / 6, end: 4 / 6, support: ground },
      { part: "rightFoot", kind: "plant", start: 5 / 6, end: 1, support: ground },
    ]);
  });

  test("books no empty window for an end that lifts at the settle", () => {
    // The right hand swings over 1-2 s and 3-4 s.
    assert.deepEqual(planCrabWalkContacts(clock, [{ part: "rightHand", phase: 0 }]), [
      { part: "rightHand", kind: "plant", start: 2 / 6, end: 3 / 6, support: ground },
      { part: "rightHand", kind: "plant", start: 4 / 6, end: 1, support: ground },
    ]);
  });

  test("lists each end's windows in the order the ends are given", () => {
    const parts = planCrabWalkContacts(clock, [
      { part: "leftFoot", phase: 0 },
      { part: "leftHand", phase: 0.5 },
    ]).map((window) => window.part);
    assert.deepEqual(parts, ["leftFoot", "leftFoot", "leftHand", "leftHand", "leftHand"]);
  });
});
