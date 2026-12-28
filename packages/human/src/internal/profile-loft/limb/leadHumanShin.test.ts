import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { leadHumanShin } from "./leadHumanShin";
import { padHumanStation } from "./padHumanStation";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

const TUBEROSITY: number = HUMAN_LEG_FORM.swellings.tibialTuberosity!.place;
/** A woman of the usual girths, with bones that stand upright. */
const WOMAN = {
  stature: 1629, thighCircumference: 580, lowerThighCircumference: 371, kneeCircumference: 362, calfCircumference: 352, ankleCircumference: 205,
  kneeBreadth: 92.5, bimalleolarBreadth: 64.4, sex: "female" as const, bodyFatPercentage: 28,
};
const JOINTS: readonly AutoMovieVector3Tuple[] = [[85, 875, 0], [85, 465, 0], [85, 60, 0]];
const stationsOf = (body: typeof WOMAN): IHumanLimbForm.IStation[] =>
  leadHumanShin(HUMAN_LEG_FORM.stations.map((station) => padHumanStation(station, body)), TUBEROSITY, body);

let standing: IHumanLimbTube | undefined;
afterAll((): void => {
  standing = undefined;
});

function standingShin(): IHumanLimbTube {
  standing ??= prepareHumanLimbTube(
    { ...HUMAN_LEG_FORM, stations: stationsOf(WOMAN) }, JOINTS, [0, 0, 1], WOMAN as Partial<Parameters<typeof prepareHumanLimbTube>[3]> as Parameters<typeof prepareHumanLimbTube>[3]);
  return standing;
}

/** How far the skin in front stands before the straight line from the tuberosity to the ankle, by the share of the way. */
function bowOf(leg: Pick<IHumanLimbTube, "at">): (share: number) => number {
  const ankle: number = HUMAN_LEG_FORM.stations.find(({ least }) => least !== undefined)!.place;
  const frontAt = (share: number): number => leg.at(TUBEROSITY + share * (ankle - TUBEROSITY), 90)[2];
  const top = frontAt(0);
  const bottom = frontAt(1);
  return (share) => frontAt(share) - (1 - share) * top - share * bottom;
}

test.each([8, 16])("the straight shin uses two endpoints for %d interior samples", (count): void => {
  const drawings = new Set<IHumanLimbTube>();
  let points = 0;
  const bow = bowOf({ at(place, turn) {
    ++points;
    assert.equal(turn, 90);
    return [0, 900 - place * 400, 75 - 20 * place];
  } });
  for (let i = 1; i <= count; ++i) {
    assert.ok(Math.abs(bow(i / (count + 1))) < 1e-12);
    drawings.add(standingShin());
  }
  assert.deepEqual([drawings.size, points], [1, count + 2]);
});

test("the front of the shin runs nearly straight from the tuberosity to the ankle", (): void => {
  const bow: (share: number) => number = bowOf(standingShin());
  for (const [share, asked] of [[0.25, 2], [0.4, 3.5], [0.5, 3], [0.65, 0.5], [0.8, -2.5], [0.9, -2]] as const) {
    const actual = bow(share);
    // Own: the profile is an estimate, and a thumb feels no dent of 3 mm on the way down.
    assert.ok(Math.abs(actual - asked) < 3, `${actual.toFixed(1)} for ${asked} at ${share}`);
  }
});

test("the front runs down from the kneecap over the tuberosity and never comes forward again", (): void => {
  const leg = standingShin();
  const fronts: number[] = Array.from({ length: 16 }, (_, i) => leg.at(1.016 + 0.02 * i, 90)[2]);
  const told: string = fronts.map((front) => front.toFixed(1)).join(" ");
  // The least of a turn that shows is 1 mm, and the kneecap stood 23 mm before the skin 60 mm lower.
  assert.ok(fronts.every((front, i) => i === 0 || front < fronts[i - 1]! + 0.5), told);
  assert.ok(fronts[0]! - fronts[7]! < 14, told);
  // Own limit: over 8 mm on each side a turn of a fifth is a crease under the kneecap, as the picture showed one.
  assert.ok(fronts.slice(1, -1).every((front, i) => fronts[i]! + fronts[i + 2]! - 2 * front < 0.2 * 0.02 * 405), told);
});

test("a heavier calf stands farther behind the shin and not before it", (): void => {
  const [usual, heavy]: IHumanLimbForm.IStation[][] = [WOMAN, { ...WOMAN, calfCircumference: 420 }].map(stationsOf);
  const calves: number[][] = [usual!, heavy!].map((stations) => stations.flatMap(({ girth, median }) => (girth.calfCircumference === undefined ? [] : [median!.front!])));
  assert.equal(calves[0]!.length, 5);
  assert.deepEqual(calves[1], calves[0]);
});

test("stations stay in the order of the leg", (): void => {
  const places: number[] = stationsOf(WOMAN).map(({ place }) => place);
  assert.deepEqual(places, [...places].sort((a, b) => a - b));
});

test.each([1, 2])("the shin shares untouched sections and reads each tape at most twice at scale %s", (scale): void => {
  type Station = IHumanLimbForm.IStation;
  const original: readonly Station[] = HUMAN_LEG_FORM.stations;
  const extra: Station[] = Array.from({ length: (scale - 1) * original.length }, (_, i) => ({
    ...original[6]!, place: 1.18 + 0.08 * i / original.length,
  }));
  const rows: Station[] = [...original.slice(0, 7), ...extra, ...original.slice(7)];
  const visits: number[] = rows.map(() => 0);
  const input: Station[] = rows.slice();
  rows.forEach((station, i) => Object.defineProperty(input, i, {
    get(): Station {
      ++visits[i]!;
      return station;
    },
  }));
  const result: Station[] = leadHumanShin(input, TUBEROSITY, WOMAN);
  const plain: Station[] = leadHumanShin(original, TUBEROSITY, WOMAN);
  assert.deepEqual(result.filter(({ place }) => !extra.some((one) => one.place === place)), plain);
  assert.equal(result.length, rows.length + 3);
  assert.ok(result.every((row, i) => !i || row.place > result[i - 1]!.place));
  for (const row of rows)
    if (row.girth.calfCircumference === undefined) assert.ok(result.includes(row));
  assert.ok(visits.every((count) => count > 0 && count <= 2), visits.join());
});
