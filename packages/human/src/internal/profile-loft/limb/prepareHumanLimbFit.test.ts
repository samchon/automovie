import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";

const station = (place: number, fields: Partial<IHumanLimbForm.IStation>): IHumanLimbForm.IStation =>
  ({ place, girth: { neckCircumference: 1 }, front: 0, side: 0, ratio: 1, square: 0, ...fields });
const FORM: IHumanLimbForm = {
  stations: [
    station(0, { section: "waist" }), station(1, { section: "chest" }),
    station(2, { corner: "front" }), station(3, { corner: "behind", front: 0.2 }), station(4, {}),
  ],
  hip: { crotch: -3, seat: -2, highHip: -1, waist: 0, end: 1 },
  reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 },
  swellings: {},
};

test("Verify trunk transitions against relocated landmarks and actual sternum support", () => {
  const way: AutoMovieVector3Tuple[] = Array.from({ length: 6 }, (_, i) => [0, 100 * i, 0]);
  const work = [16, 32].map((n) => {
    const place = (i: number) => 0.2 + 3.2 * i / n;
    const rows = Array.from({ length: n + 1 }, (_, i) => station(place(i), {
      front: 0.05,
      ...(i === 0 && { section: "hip" as const }),
      ...(i === 3 * n / 8 && { section: "waist" as const }),
      ...(i === 5 * n / 8 && { section: "chest" as const }),
      ...(i === 13 * n / 16 && { level: "suprasternale" as const }),
    }));
    let copied = 0;
    const read = (move: (value: number) => number) => {
      let posing = true;
      const form = {
        ...FORM,
        stations: rows.map((row, i) => new Proxy({ ...row, place: move(row.place) }, {
          ownKeys(station) {
            if (posing && (i === 0 || i > 13 * n / 16)) ++copied;
            return Reflect.ownKeys(station);
          },
        })),
        breast: { place: move(place(5 * n / 8)), fold: 0.2, upper: 0.4, half: 32 },
        hip: { crotch: move(0), seat: move(place(0)), highHip: move(place(3 * n / 16)),
          waist: move(place(3 * n / 8)), end: move(place(5 * n / 8)) },
      };
      return prepareHumanLimbFit(form, {
        // The first tape read ends the pose pass. Later fit trials
        // can legitimately copy any station to settle its radius.
        get sex() {
          posing = false;
          return "male" as const;
        },
        neckCircumference: 80 * Math.PI, lordoticAngle: 33, kyphoticAngle: 60.12,
      })(way, [0, 0, 1]).rest!.stations;
    };
    const base = read((x) => x);
    const shifted = read((x) => x * 0.75 + 0.4);
    assert.equal(base[0]!.front, 0.05);
    const expected = [0.0375, 0.06];
    const missed = [base[3 * n / 8]!.front, base[13 * n / 16]!.front]
      .filter((value, i) => !(Math.abs(value - expected[i]!) < 1e-12));
    assert.deepEqual(read((x) => x), base);
    return [copied, base.filter(({ front }, i) => Math.abs(front - shifted[i]!.front) > 1e-12).length, missed];
  });
  assert.deepEqual(work, [[0, 0, []], [0, 0, []]]);
});

test("a fit requires the tape used by its sections", () => {
  assert.throws(() => prepareHumanLimbFit(FORM, {}), { name: "RangeError", message: "Missing measure: neckCircumference" });
});

test.each([0, 1, 3])("the first station %i sets which neck landmarks a fitted trunk can use", (first) => {
  const fit = prepareHumanLimbFit(FORM, { neckCircumference: 80 * Math.PI }, undefined, first);
  const tube = fit([[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0], [0, 400, 0], [0, 500, 0]], [0, 0, 1]);
  const point = tube.at(3, 90);
  // Without the notch the 40 mm radius keeps its 8 mm shift. With it the skin follows the two fitted ends.
  const expected = first <= 2 ? (tube.at(2, 90)[2] + tube.at(4, 90)[2]) / 2 : 48;
  assert.ok(Math.abs(point[2] - expected) < 0.01);
  assert.ok(Math.abs(tube.placeOf(point)! - 3) < 1e-6);
  assert.ok(Math.abs(tube.placeOf(tube.at(4, 0))! - 4) < 1e-6);
});

test("reading every direction of a section computes the limb frame once per place", () => {
  let jointReads: number = 0;
  const raw: readonly AutoMovieVector3Tuple[] = [[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0], [0, 400, 0], [0, 500, 0]];
  const counted: AutoMovieVector3Tuple[] = raw.map((joint) => new Proxy(joint, {
    get(target, key, receiver) {
      if (key === "0" || key === "1" || key === "2") ++jointReads;
      return Reflect.get(target, key, receiver);
    },
  }));
  const tube = prepareHumanLimbFit(FORM, { neckCircumference: 80 * Math.PI })(counted, [0, 0, 1]);
  jointReads = 0;
  tube.at(1.5, 0);
  const readsForOneDirection: number = jointReads;
  assert.ok(readsForOneDirection > 0);
  jointReads = 0;
  const firstRing = Array.from({ length: 36 }, (_, i) => tube.at(2.5, 10 * i));
  // All 36 directions at one place read the frame the exact same number of times as 1 direction (cached per place).
  assert.equal(jointReads, readsForOneDirection);
  // Positive control: 36 distinct places perform 36x as many frame reads.
  jointReads = 0;
  const distinct = Array.from({ length: 36 }, (_, i) => tube.at(1.5 + 0.02 * i, 0));
  assert.ok(jointReads >= 10 * readsForOneDirection, `${jointReads} for 36 distinct places`);
  assert.notDeepEqual(firstRing[0], distinct[0]);
});
