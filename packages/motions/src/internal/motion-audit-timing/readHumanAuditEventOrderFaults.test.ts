import type { IAutoMovieMotionHumanAuditTiming } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanAuditEventOrderFaults } from "./readHumanAuditEventOrderFaults";

/** A 2 s wave from 1 s with `ready` at 0.5 s and `relax` at 1.5 s. */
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

test("compares each event with the last one found, skipping a missing one between", () => {
  assert.deepEqual(readHumanAuditEventOrderFaults(WAVE, ["relax", "stroke", "ready"]), [
    "wave: no event stroke",
    "wave: ready at 0.5 s before relax at 1.5",
  ]);
});
