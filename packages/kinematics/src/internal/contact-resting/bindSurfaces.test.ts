import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPasses } from "../leg-solving/IPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { bindSurfaces } from "./bindSurfaces";

test("one staging has its surfaces prepared once, and another one its own", (): void => {
  const { staging, passes } = timeStaging({
    ...TRIAL_SETTING, id: "arm", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
    statements: [momentAt("start", 0), momentAt("end", 1)],
  });
  let count: number = 0;
  const prepareSurfaces: IPasses["prepareSurfaces"] = (stage) => {
    ++count;
    return passes.prepareSurfaces(stage);
  };
  const bound = bindSurfaces({ prepareSurfaces });
  const first = bound.prepareSurfaces(staging);
  assert.equal(bound.prepareSurfaces(staging), first);
  assert.equal(count, 1);

  const other = { ...staging, bodies: [] };
  assert.equal(bound.prepareSurfaces(other).bodies.length, 0);
  assert.equal(bound.prepareSurfaces(staging).bodies.length, 1);
  assert.equal(count, 3);
});
