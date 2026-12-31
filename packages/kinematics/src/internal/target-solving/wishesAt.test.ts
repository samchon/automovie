import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { wishesAt } from "./wishesAt";

test.each([32, 64])("%i independent wishes read their resolved coordinates once", (count) => {
  const axes = Array.from({ length: count }, () => "x" as const);
  const { staging, schedule } = timeStaging({
    ...TRIAL_SETTING, id: "wishes", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", axes, 0.1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...axes.map((_, i) => goalOnValue({
        id: "aim" + i, at: atMoment("end"), body: "arm", of: "h" + i, axis: "turn", value: i + 1, spread: 0,
      })),
    ],
  });
  let reads = 0;
  const statements = staging.statements.map((one) => ({
    ...one, get coordinates() { ++reads; return one.coordinates; },
  }));
  const wishes = wishesAt({ ...staging, statements }, schedule.seconds, 1);
  for (let i = count - 1; i >= 0; --i) assert.equal(wishes.value(0, i), i + 1);
  assert.equal(wishes.value(0, count), null);
  assert.ok(reads <= 2 * count, String(reads));
});
