import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ANKLE_REACH } from "./HUMAN_ANKLE_REACH";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { adaptHumanLegForm } from "./adaptHumanLegForm";
import { frameHumanLimb } from "./frameHumanLimb";
import { partHumanLegs } from "./partHumanLegs";
import { scaleHumanAnkle } from "./scaleHumanAnkle";

test("changed knee stations retain their authored and shared mesh addresses", () => {
  const form: IHumanLimbForm = {
    ...HUMAN_LEG_FORM,
    stations: HUMAN_LEG_FORM.stations.map((station) => ({
      ...station, place: station.place === 0.957 ? 0.95 : station.place === 1.015 ? 1.02 : station.place,
    })),
    swellings: { ...HUMAN_LEG_FORM.swellings,
      tibialTuberosity: { ...HUMAN_LEG_FORM.swellings.tibialTuberosity!, place: 1.13 },
    },
  };
  const { legStations } = adaptHumanLegForm(form, [[90, 900, 0], [90, 500, 0], [120, 100, 0]], {
    stature: 1750, midpatellaHeight: 480, kneeCircumference: 370, calfCircumference: 360,
    ankleCircumference: 220, thighCircumference: 550, lowerThighCircumference: 400,
  } as Parameters<typeof adaptHumanLegForm>[2]);
  for (const [key, place] of [[0.957, 0.95], [1.015, 1.02], [1.128, 1.13]] as const) {
    assert.ok(Number.isFinite(legStations[place]));
    assert.equal(legStations[key], legStations[place]);
  }
});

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
  const { stations, swellings, legStations } = adaptHumanLegForm(HUMAN_LEG_FORM, [[90, 900, 0], [90, 500, 0], [120, 100, 0]], body);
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
  assert.equal(legStations[1.128], swellings.tibialTuberosity!.place);
  assert.ok(Math.abs(legStations[1.015]! - knee) < 1e-12);
  assert.equal(legStations[1.311], tapes[2]!.place);
  assert.equal(legStations[1.876], ankle.place);
  for (const { place } of HUMAN_LEG_FORM.stations)
    assert.ok(stations.some((station) => station.place === legStations[place]), `lost station ${place}`);
  assert.equal(swellings.medialMalleolus!.place, 1.976);
  const original = HUMAN_LEG_FORM.swellings.vastusMedialis!;
  const belly = swellings.vastusMedialis!;
  // The thick part is on the thigh, with the same fraction of its
  // length above the lower tape. Its tip inserts on the kneecap.
  const border = stations.find(({ girth }) => girth.lowerThighCircumference === 1)!.place;
  const share = (place: number, low: number) => (place - 0.252) / (low - 0.252);
  assert.ok(Math.abs(share(belly.place, border) - share(original.place, 0.957)) < 1e-12);
  assert.ok(Math.abs(share(belly.place - belly.above, border) - share(original.place - original.above, 0.957)) < 1e-12);
  assert.ok(Math.abs(belly.place + belly.below - knee - (original.place + original.below - 1.015)) < 1e-12);
  assert.equal(belly.direction, original.direction);
  assert.equal(belly.width, original.width);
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

test.each([
  [1.12, 1.15, 1.12, 1.15],
  [0.94, 1.65, 0.94, 1.65],
  [1.2, 1.1, 1.12, 1.15],
  [1.015, 1.311, 1.015, 1.311],
])("muscle ends follow the fitted tapes for knee %s and calf %s while the bone spans stay fixed", (askedKnee, askedCalf, knee, calf): void => {
  const body = {
    stature: 1750, midpatellaHeight: 900 - 400 * askedKnee, calfHeight: 900 - 400 * askedCalf,
    kneeCircumference: 370, calfCircumference: 360, ankleCircumference: 220, thighCircumference: 550, lowerThighCircumference: 400,
  } as Parameters<typeof adaptHumanLegForm>[2];
  const { swellings } = adaptHumanLegForm(HUMAN_LEG_FORM, [[90, 900, 0], [90, 500, 0], [120, 100, 0]], body);
  // The two tapes bound 118.4 mm on this 400 mm shin. Beyond them
  // each end moves with the nearest tape, without changing length.
  const level = (place: number): number => {
    if (place <= 1.015) return knee + place - 1.015;
    if (place >= 1.311) return calf + place - 1.311;
    return knee + (calf - knee) * (place - 1.015) / 0.296;
  };
  for (const name of ["patella", "tibialTuberosity", "bicepsTendon", "gastrocnemiusMedial", "gastrocnemiusLateral", "soleus", "peroneal"]) {
    const source = HUMAN_LEG_FORM.swellings[name]!;
    const fitted = swellings[name]!;
    assert.ok(Math.abs(fitted.place - level(source.place)) < 1e-12, name);
    assert.equal(fitted.width, source.width);
    if (source.tissue === "bone") {
      assert.deepEqual([fitted.above, fitted.below], [source.above, source.below]);
      continue;
    }
    const upper = fitted.place - fitted.above - level(source.place - source.above);
    const lower = fitted.place + fitted.below - level(source.place + source.below);
    assert.ok(fitted.above > 0 && fitted.below > 0);
    assert.ok(Math.max(Math.abs(upper), Math.abs(lower)) < 1e-12, `${name} errors ${upper}, ${lower}`);
  }
});

test.each([8, 16])("the %d extra calf marks share the same readings of the knee and calf", (count): void => {
  let reads = 0;
  const stations = HUMAN_LEG_FORM.stations.map((station) =>
    station.place === 1.015 || station.place === 1.311
      ? { ...station, get place() {
        ++reads;
        return station.place;
      } }
      : station);
  const body = {
    stature: 1750, midpatellaHeight: 490, calfHeight: 360,
    kneeCircumference: 370, calfCircumference: 360, ankleCircumference: 220, thighCircumference: 550, lowerThighCircumference: 400,
  } as Parameters<typeof adaptHumanLegForm>[2];
  const draw = (swellings: IHumanLimbForm["swellings"]): IHumanLimbForm =>
    adaptHumanLegForm({ ...HUMAN_LEG_FORM, stations, swellings }, [[90, 900, 0], [90, 500, 0], [120, 100, 0]], body);
  const base = draw(HUMAN_LEG_FORM.swellings);
  const once = reads;
  const muscle = HUMAN_LEG_FORM.swellings.gastrocnemiusMedial!;
  const marks = Array.from({ length: count }, (_, i) => [`head${i}`, { ...muscle, direction: i }] as const);
  const fitted = draw({ ...HUMAN_LEG_FORM.swellings, ...Object.fromEntries(marks) });
  assert.deepEqual(fitted.stations, base.stations);
  for (const [name, mark] of marks)
    assert.deepEqual(fitted.swellings[name], { ...base.swellings.gastrocnemiusMedial, direction: mark.direction });
  assert.ok(once > 0);
  assert.equal(reads - once, once);
});

test.each([8, 16])("the %d stated leg heights skip the common heights and reach the measured planes", (count) => {
  let common = 0;
  let own = 0;
  let misses = 0;
  for (let i = 0; i < count; ++i) {
    const joints: AutoMovieVector3Tuple[] = [[90, 900 + i, 0], [90, 500, 0], [120, 100, 0]];
    const body = {
      stature: 1750, calfHeight: 360, kneeCircumference: 370, calfCircumference: 360,
      ankleCircumference: 220, thighCircumference: 550, lowerThighCircumference: 400,
      get midpatellaHeight() {
        ++common;
        return 490;
      },
      get inseam() {
        ++common;
        return 665;
      },
    } as Parameters<typeof adaptHumanLegForm>[2];
    const height = i % 2 ? 480 : 500;
    const inseam = 660 + i;
    const form = adaptHumanLegForm(HUMAN_LEG_FORM, joints, body, {
      get midpatellaHeight() {
        ++own;
        return height;
      },
      get inseam() {
        ++own;
        return inseam;
      },
    }, () => { ++misses; });
    const frame = frameHumanLimb(joints, [0, 0, 1]);
    const knee = form.stations.find(({ girth }) => girth.kneeCircumference === 1 && Object.keys(girth).length === 1)!;
    assert.ok(Math.abs(frame(knee.place).origin[1] - height) < 1e-9);
    assert.ok(Math.abs(frame(form.stations[0]!.place).origin[1] - inseam - 100) < 1e-9);
  }
  assert.deepEqual([common, own, misses], [0, 2 * count, 0]);
});

test.each([450, 460])("the limit above the calf reports the requested %d mm and the drawn height", (calfHeight) => {
  const body = {
    stature: 1750, midpatellaHeight: 500, calfHeight, kneeCircumference: 370, calfCircumference: 360,
    ankleCircumference: 220, thighCircumference: 550, lowerThighCircumference: 400,
  } as Parameters<typeof adaptHumanLegForm>[2];
  const joints: AutoMovieVector3Tuple[] = [[90, 900, 0], [90, 500, 0], [120, 100, 0]];
  const found: [string, number, number, number][] = [];
  const form = adaptHumanLegForm(HUMAN_LEG_FORM, joints, body, undefined, (key, place, asked, drawn) => {
    found.push([key, place, asked, drawn]);
  });
  const tape = form.stations.find(({ girth }) => girth.calfCircumference === 1)!;
  const actual = frameHumanLimb(joints, [0, 0, 1])(tape.place).origin[1];
  assert.ok(Math.abs(actual - 440) < 1e-10);
  assert.equal(found.length, 1);
  const [key, place, asked, drawn] = found[0]!;
  assert.deepEqual([key, asked], ["calfHeight", calfHeight]);
  assert.ok(Math.abs(place - tape.place) < 1e-12 && Math.abs(drawn - actual) < 1e-10);
});

test("a limit on either side of the knee or calf names the actual section on unequal bones", () => {
  const joints: AutoMovieVector3Tuple[] = [[90, 932, 0], [90, 500, 0], [120, 100, 0]];
  const frame = frameHumanLimb(joints, [0, 0, 1]);
  for (const [midpatellaHeight, calfHeight] of [[550, 480], [420, 215]] as const) {
    const body = {
      stature: 1750, midpatellaHeight, calfHeight, kneeCircumference: 370, calfCircumference: 360,
      ankleCircumference: 220, thighCircumference: 550, lowerThighCircumference: 400,
    } as Parameters<typeof adaptHumanLegForm>[2];
    const found: string[] = [];
    const form = adaptHumanLegForm(HUMAN_LEG_FORM, joints, body, {}, (key, place, asked, drawn) => {
      assert.equal(asked, key === "midpatellaHeight" ? midpatellaHeight : calfHeight);
      assert.ok(Math.abs(frame(place).origin[1] - drawn) < 1e-10);
      found.push(key);
    });
    assert.deepEqual(found, ["midpatellaHeight", "calfHeight"]);
    const knee = form.stations.find(({ girth }) => girth.kneeCircumference === 1 && Object.keys(girth).length === 1)!;
    const calf = form.stations.find(({ girth }) => girth.calfCircumference === 1)!;
    assert.ok(knee.place < calf.place);
  }
});

test.each([500, 560])("a shin ending at %d mm with no single height inverse identifies both missing measurements", (height) => {
  const body = {
    stature: 1750, calfHeight: 360, kneeCircumference: 370, calfCircumference: 360,
    ankleCircumference: 220, thighCircumference: 550, lowerThighCircumference: 400,
  } as Parameters<typeof adaptHumanLegForm>[2];
  const joints: AutoMovieVector3Tuple[] = [[90, 900, 0], [90, 500, 0], [120, height, 0]];
  const found: [string, number, number][] = [];
  const miss = Object.assign(() => assert.fail("No numerical error without a unique height."), {
    missing(key: string, place: number, asked: number) {
      found.push([key, place, asked]);
    },
  });
  const fitted = adaptHumanLegForm(HUMAN_LEG_FORM, joints, body, { midpatellaHeight: 480 }, miss);
  assert.deepEqual(found, [["midpatellaHeight", 1.015, 480], ["calfHeight", 1.311, 360]]);
  assert.equal(fitted.swellings, HUMAN_LEG_FORM.swellings);
  found.length = 0;
  const fromInseam = adaptHumanLegForm(HUMAN_LEG_FORM, joints, { ...body, glutealFurrowHeight: 710 }, { inseam: 560 }, miss);
  assert.deepEqual(found, [["calfHeight", 1.311, 360], ["thighCircumference", 0.252, 550]]);
  assert.equal(fromInseam.legStations[0.252], fitted.legStations[0.252]);
});
