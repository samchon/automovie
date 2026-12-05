import type { IAutoMovieMotionHumanAuditTiming } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";

import { measureHumanAuditEventSeparation } from "./measureHumanAuditEventSeparation";
import { readHumanAuditEventOrderFaults } from "./readHumanAuditEventOrderFaults";
import { readHumanAuditEventTime } from "./readHumanAuditEventTime";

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

describe("readHumanAuditEventTime", () => {
  test("places a named event at its action's start plus its local second", () => {
    assert.equal(readHumanAuditEventTime(WAVE, "ready"), 1.5);
    assert.equal(readHumanAuditEventTime(NOD, "ready"), 3.5);
  });

  test("refuses an undeclared event, naming the declared ones", () => {
    assert.throws(() => readHumanAuditEventTime(NOD, "relax"), /declares ready/);
  });
});

describe("readHumanAuditEventOrderFaults", () => {
  test("reports each reversed and each missing event of a stated order", () => {
    assert.deepEqual(readHumanAuditEventOrderFaults(WAVE, ["relax", "ready", "stroke"]), [
      "wave: ready at 0.5 s before relax at 1.5",
      "wave: no event stroke",
    ]);
  });

  test("accepts events in order and a repeated instant", () => {
    assert.deepEqual(readHumanAuditEventOrderFaults(WAVE, ["ready", "relax"]), []);
    assert.deepEqual(readHumanAuditEventOrderFaults(WAVE, ["ready", "ready"]), []);
  });
});

describe("measureHumanAuditEventSeparation", () => {
  test("measures the film seconds between two actions' events either way round", () => {
    assert.equal(measureHumanAuditEventSeparation(WAVE, "ready", NOD, "ready"), 2);
    assert.equal(measureHumanAuditEventSeparation(NOD, "ready", WAVE, "ready"), 2);
  });
});
