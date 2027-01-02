import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { findTouches } from "./findTouches";

test("automatic outside-touch scanning is excluded from findTouches", (): void => {
  const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "outside-excluded", end: atMoment("end"),
    bodies: [placeBody("one", rig), placeBody("other", rig)],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      { type: "meeting", id: "law", during: spanOf(atMoment("begin")), law: { type: "solid" }, a: { bodies: ["one"] }, b: { bodies: ["other"] } },
    ],
  });
  const found = findTouches(timed, {
    pieces: [],
    measured: [],
    touches: [],
    counts: new Map(),
    begin: 0,
    ends: () => Float64Array.of(1, 1),
    write: () => null,
  });
  assert.deepEqual(found, { next: null, open: [], fresh: [] });
});
