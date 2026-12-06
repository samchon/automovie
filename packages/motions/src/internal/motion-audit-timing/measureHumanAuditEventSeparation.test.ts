import type { IAutoMovieMotionHumanAuditTiming } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureHumanAuditEventSeparation } from "./measureHumanAuditEventSeparation";

/** A 2 s wave from 1 s with `ready` at 0.5 s. */
const WAVE: IAutoMovieMotionHumanAuditTiming.ISpan = {
  name: "wave",
  offset: 1,
  entryTime: 1,
  end: 3,
  plan: { end: 2, events: [{ name: "ready", time: 0.5 }], contacts: [] },
};

/** A 1 s nod from 3 s with `ready` at 0.5 s. */
const NOD: IAutoMovieMotionHumanAuditTiming.ISpan = {
  name: "nod",
  offset: 3,
  entryTime: 3,
  end: 4,
  plan: { end: 1, events: [{ name: "ready", time: 0.5 }], contacts: [] },
};

test("measures the film seconds between two actions' events either way round", () => {
  // 1.5 s and 3.5 s on the film.
  assert.equal(measureHumanAuditEventSeparation(WAVE, "ready", NOD, "ready"), 2);
  assert.equal(measureHumanAuditEventSeparation(NOD, "ready", WAVE, "ready"), 2);
  assert.equal(measureHumanAuditEventSeparation(WAVE, "ready", WAVE, "ready"), 0);
});
