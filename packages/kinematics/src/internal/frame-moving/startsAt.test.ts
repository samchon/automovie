import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { placeStarts } from "./placeStarts";
import { startsAt } from "./startsAt";

test("one start per shared ancestor even when both halves of each frame read it", () => {
  for (const size of [1, 16, 32]) {
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "tower", end: atMoment("end"),
      statements: [momentAt("end", 1)],
      bodies: Array.from({ length: size }, (_, index) => {
        const next = onBody(`box${index + 1}`);
        return placeBody(`box${index}`, rig, index + 1 === size ? {} : {
          in: { type: "aligned", place: next, attitude: next },
        });
      }),
    });
    const placed = placeStarts(timed);
    assert.ok(placed.success);
    assert.equal(placed.value.bodies.length, size);
    let visits = 0;
    const bodies = timed.staging.bodies.map((body) => {
      const start = body.start!;
      return { ...body, start: { ...start, get in() { ++visits; return start.in; } } };
    });
    const passes = { ...timed.passes, startsOf: () => placed };
    const seconds = timed.schedule.seconds;
    const all = acceptStaged(startsAt({ staging: { ...timed.staging, bodies }, passes }, seconds, 0));
    assert.deepEqual(all, placed.value.bodies);
    assert.equal(visits, size);
    const later = bodies.map((body, i) => i + 1 === size ? body : { ...body, from: 1 });
    assert.deepEqual(acceptStaged(startsAt({ staging: { ...timed.staging, bodies: later }, passes }, seconds, 1)), []);
  }
});
