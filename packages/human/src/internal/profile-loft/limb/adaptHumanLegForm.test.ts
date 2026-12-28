import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { adaptHumanLegForm } from "./adaptHumanLegForm";

test.each([[1.12, 1.15], [0.94, 1.65], [1.015, 1.311]])("the shin keeps its landmarks between %s and %s", (knee, calf): void => {
  const body = {
    stature: 1750, midpatellaHeight: 900 - 400 * knee, calfHeight: 900 - 400 * calf,
    kneeCircumference: 370, calfCircumference: 360, ankleCircumference: 220, thighCircumference: 550, lowerThighCircumference: 400,
  } as Parameters<typeof adaptHumanLegForm>[2];
  const { stations, swellings } = adaptHumanLegForm(HUMAN_LEG_FORM, [[90, 900, 0], [90, 500, 0], [120, 100, 0]], body);
  const tapes = stations.filter(({ girth }) => girth.calfCircumference !== undefined);
  const ankle = stations.find(({ girth }) => girth.ankleCircumference === 1 && Object.keys(girth).length === 1)!;
  const order = [knee, swellings.patella!.place, swellings.lateralCondyle!.place, swellings.fibularHead!.place,
    swellings.tibialTuberosity!.place, tapes[0]!.place, swellings.gastrocnemiusLateral!.place, tapes[1]!.place,
    swellings.gastrocnemiusMedial!.place, tapes[2]!.place, swellings.shin!.place, tapes[3]!.place, swellings.soleus!.place,
    tapes[4]!.place, ankle.place];
  assert.ok(order.every((place, i) => !i || place > order[i - 1]!), order.join());
  assert.deepEqual(tapes.map(({ girth }) => girth.calfCircumference), [0.94, 0.983, 1, 0.987, 0.48]);
  assert.ok(Math.abs(tapes[2]!.place - calf) < 1e-12);
  assert.equal(stations.filter(({ place }) => place === swellings.tibialTuberosity!.place).length, 1);
  assert.equal(swellings.medialMalleolus!.place, 1.976);
});
