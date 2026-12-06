import type { IAutoMovieMotionHumanAuditTiming } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanAuditTimingFaults } from "./readHumanAuditTimingFaults";

/** A 2 s wave from 1 s with `ready` at a quarter and `relax` at three quarters. */
const WAVE: IAutoMovieMotionHumanAuditTiming.ISpan = {
  name: "wave",
  offset: 1,
  entryTime: 1,
  end: 3,
  plan: {
    end: 2,
    events: [
      { name: "ready", time: 0.5 },
      { name: "relax", time: 1.5 },
    ],
    contacts: [],
  },
};

/** A 1 s nod from 3 s with `ready` at a half. */
const NOD: IAutoMovieMotionHumanAuditTiming.ISpan = {
  name: "nod",
  offset: 3,
  entryTime: 3,
  end: 4,
  plan: { end: 1, events: [{ name: "ready", time: 0.5 }], contacts: [] },
};

describe("readHumanAuditTimingFaults", () => {
  test("reports nothing for coherent actions in order", () => {
    assert.deepEqual(readHumanAuditTimingFaults([WAVE, NOD]), []);
  });

  test("lists each incoherent declaration of an action in order", () => {
    const early: IAutoMovieMotionHumanAuditTiming.ISpan = {
      name: "nod",
      offset: 2.5,
      entryTime: 2.5,
      end: 3.5,
      plan: {
        end: 1,
        events: [
          { name: "ready", time: 0.5 },
          { name: "ready", time: 0.6 },
          { name: "late", time: 1.5 },
        ],
        contacts: [
          { part: "rightHand", kind: "grip", start: 0.6, end: 0.4, support: { kind: "ground" } },
        ],
        contact: "impact",
        feigned: 0.5,
      },
    };
    assert.deepEqual(readHumanAuditTimingFaults([WAVE, early]), [
      "1 nod: entered at 2.5 before wave ends",
      "1 nod: event ready twice",
      "1 nod: event late at 1.5 s",
      "1 nod: grip of rightHand from 0.6 to 0.4",
      "1 nod: contact impact is none of its events",
      "1 nod: both a contact and a feigned contact",
    ]);
  });

  test("reports an action's own clock out of order", () => {
    const reversed: IAutoMovieMotionHumanAuditTiming.ISpan = {
      ...NOD,
      offset: 3.5,
      entryTime: 3,
      end: 5,
      plan: { ...NOD.plan, end: 0 },
    };
    assert.deepEqual(readHumanAuditTimingFaults([reversed]), [
      "0 nod: duration 0",
      "0 nod: entered at 3 before its start 3.5",
      "0 nod: ends at 5, after its plan's 3.5",
      "0 nod: event ready at 0.5 s",
    ]);
  });
});
