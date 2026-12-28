import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ANKLE_REACH } from "./HUMAN_ANKLE_REACH";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { adaptHumanLegForm } from "./adaptHumanLegForm";
import { partHumanLegs } from "./partHumanLegs";
import { scaleHumanAnkle } from "./scaleHumanAnkle";

test.each([4, 8])("only the active landmarks of %d legs need a reading or a new ankle band", (count): void => {
  let calves = 0;
  let folds = 0;
  let bands = 0;
  let heights = 0;
  const joints: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] =
    [[90, 900, 0], [90, 500, 0], [120, 100, 0]];
  for (let i = 0; i < count; ++i) {
    const body = {
      stature: 1750, kneeCircumference: 370, calfCircumference: 360, ankleCircumference: 220,
      thighCircumference: 550, lowerThighCircumference: 400,
      get calfHeight() {
        ++calves;
        return 350 + i;
      },
      get glutealFurrowHeight() {
        ++folds;
        return 780;
      },
    } as Parameters<typeof adaptHumanLegForm>[2];
    const measured = adaptHumanLegForm(HUMAN_LEG_FORM, joints, body);
    const hip: [number, number, number] = [90, 900, 0];
    Object.defineProperty(hip, 1, { get() {
      ++heights;
      return 900;
    } });
    const plane = partHumanLegs(550, 750, hip, joints[2]);
    assert.equal(plane(750), partHumanLegs(550, 750, joints[0], joints[2])(750));
    const calf = measured.stations.find(({ girth }) => girth.calfCircumference === 1)!;
    assert.ok(Math.abs(calf.place - (900 - 350 - i) / 400) < 1e-12);
    if (scaleHumanAnkle(100 + i, 400).band !== HUMAN_ANKLE_REACH.band) ++bands;
    assert.ok(scaleHumanAnkle(20 + i, 400).to < HUMAN_ANKLE_REACH.to);
  }
  assert.deepEqual([calves, folds, bands, heights], [count, 0, 0, count]);
});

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

test.each([1, 2])("moving the calf locates all landmarks together at %s times the station count", (scale): void => {
  type Station = IHumanLimbForm.IStation;
  const joints: Parameters<typeof adaptHumanLegForm>[1] = [[90, 900, 0], [90, 500, 0], [120, 100, 0]];
  const body = {
    stature: 1750, midpatellaHeight: 490, calfHeight: 360,
    kneeCircumference: 370, calfCircumference: 360, ankleCircumference: 220, thighCircumference: 550, lowerThighCircumference: 400,
  } as Parameters<typeof adaptHumanLegForm>[2];
  const original: readonly Station[] = HUMAN_LEG_FORM.stations;
  // Extra intermediate tapes do not move the landmarks or change their relative order.
  const extra: Station[] = Array.from({ length: (scale - 1) * original.length }, (_, i) => ({
    ...original[1]!, place: 0.3 + 0.2 * i / original.length,
  }));
  const rows: Station[] = [original[0]!, ...extra, ...original.slice(1)];
  const visits: number[] = rows.map(() => 0);
  const stations: Station[] = rows.slice();
  rows.forEach((station, i) => Object.defineProperty(stations, i, {
    get(): Station {
      ++visits[i]!;
      return station;
    },
  }));
  const measured = (calfHeight: number): IHumanLimbForm =>
    adaptHumanLegForm({ ...HUMAN_LEG_FORM, stations }, joints, { ...body, calfHeight });
  const first: IHumanLimbForm = measured(body.calfHeight!);
  const moved: IHumanLimbForm = measured(340);
  const control: IHumanLimbForm = adaptHumanLegForm({ ...HUMAN_LEG_FORM, stations: rows }, joints, { ...body, calfHeight: 340 });
  assert.deepEqual(moved, control);
  const throughKnee = (form: IHumanLimbForm): Station[] =>
    form.stations.filter(({ place }) => place <= (joints[0]![1] - body.midpatellaHeight!) / (joints[0]![1] - joints[1]![1]));
  assert.deepEqual(throughKnee(first), throughKnee(moved));
  assert.notEqual(first.swellings.gastrocnemiusMedial!.place, moved.swellings.gastrocnemiusMedial!.place);
  assert.equal(first.swellings.hamstrings, moved.swellings.hamstrings);
  // One landmark scan and one placement per request. Reading the result takes neither.
  assert.ok(visits.every((count) => count > 0 && count <= 2 * 2), visits.join());
});
