import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_BONE_MEASURES } from "./HUMAN_BONE_MEASURES";
import { HUMAN_MEASURE_EDGE } from "./HUMAN_MEASURE_EDGE";
import { HUMAN_MEASURE_ROWS } from "./HUMAN_MEASURE_ROWS";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";
import { estimateHumanMeasures } from "./estimateHumanMeasures";
import { prepareHumanMeasureSystem } from "./prepareHumanMeasureSystem";

/** Mean stature and breadth of the face at 3, 8 and 12 years as shares of those at 18 (PMC13796033, tables 2 and 4). */
const GROWTH = { female: [[0.5778, 0.8234], [0.7748, 0.8969], [0.9286, 0.9553]], male: [[0.5412, 0.7986], [0.7266, 0.8712], [0.8571, 0.9252]] } as const;

for (const sex of ["female", "male"] as const) {
  const names: readonly HumanMeasureName[] = Object.keys(HUMAN_MEASURE_TABLE[sex]) as HumanMeasureName[];

  test(`a ${sex} person of whom nothing is known has the means and their spreads`, (): void => {
    const all: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures({}, sex);
    for (const name of names) {
      const [mean, spread]: readonly number[] = HUMAN_MEASURE_TABLE[sex][name];
      assert.equal(all[name].value, mean);
      // What is a measure's own and what the traits carry make up its whole variance.
      assert.ok(Math.abs(all[name].deviation / spread! - 1) < 0.02, name);
    }
  });

  test(`the known measures of a ${sex} person stand and each one narrows the others`, (): void => {
    const [mean, spread]: readonly number[] = HUMAN_MEASURE_TABLE[sex].stature;
    const tall: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures({ stature: mean! + 2 * spread! }, sex);
    assert.deepEqual(tall.stature, { value: mean! + 2 * spread!, deviation: 0 });
    const base: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures({}, sex);
    for (const name of names) assert.ok(tall[name].deviation <= base[name].deviation, name);
    // A tall person has long legs and feet and a high shoulder.
    for (const name of ["inseam", "footLength", "acromialHeight", "upperArmLength"] as const)
      assert.ok(tall[name].value > base[name].value, name);
    const heavy: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(
      { stature: mean!, mass: HUMAN_MEASURE_TABLE[sex].mass[0]! + 15 }, sex,
    );
    const light: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(
      { stature: mean!, mass: HUMAN_MEASURE_TABLE[sex].mass[0]! - 15 }, sex,
    );
    // At one stature the mass goes into the girths, and hardly into the bones' lengths.
    for (const name of ["waistCircumference", "hipCircumference", "thighCircumference", "chestCircumference"] as const)
      assert.ok(heavy[name].value - light[name].value > 80, name);
    assert.ok(Math.abs(heavy.inseam.value - light.inseam.value) < 40);
  });

  test(`flesh beyond the survey moves no bone of a ${sex} person and goes on moving the flesh`, (): void => {
    const [stature] = HUMAN_MEASURE_TABLE[sex].stature;
    const [mass, spread] = HUMAN_MEASURE_TABLE[sex].mass;
    // Every surveyed person lies within three spreads and a half of the mean.
    for (const side of [-1, 1]) {
      const [edge, beyond] = [3.5, 5].map((spreads) => estimateHumanMeasures({ stature: stature!, mass: mass! + side * spreads * spread! }, sex));
      for (const name of HUMAN_BONE_MEASURES)
        assert.ok(nclose(beyond![name].value, edge![name].value, 1e-9), `${name} ${edge![name].value} ${beyond![name].value}`);
      for (const name of ["waistCircumference", "hipCircumference", "neckCircumference", "neckBaseCircumference"] as const)
        assert.ok(side * (beyond![name].value - edge![name].value) > 0, name);
    }
  });

  test(`the tape over the kneecap of a ${sex} person grows beyond the survey as measured on the obese`, (): void => {
    const { stature: [stature], mass: [mass, spread] } = HUMAN_MEASURE_TABLE[sex];
    const [edge, beyond] = [3.5, 8].map((spreads) => estimateHumanMeasures({ stature: stature!, mass: mass! + spreads * spread! }, sex));
    const gain = (name: HumanMeasureName): number => beyond![name].value - edge![name].value;
    // Source: from no obesity to its third class legs gain 150 mm of girth 40 mm over the kneecap and 90 mm as far under it (PMC6254871).
    // Between the two that is 1.09 at its upper border for each mm at its middle.
    const slope: number = gain("lowerThighCircumference") / gain("kneeCircumference");
    assert.ok(Math.abs(slope - 1.09) < 0.1, slope.toFixed(3));
  });

  test(`the neck base of a ${sex} person leans within the survey under any flesh`, (): void => {
    const table: typeof HUMAN_MEASURE_TABLE[typeof sex] = HUMAN_MEASURE_TABLE[sex];
    // The ring falls from cervicale to the side neck points. How far it falls varies as the difference of two normal heights.
    const [[back, rise, ...ties], [side, run, ...links]]: readonly [readonly number[], readonly number[]] =
      [table.cervicaleHeight, table.sideNeckPointHeight];
    const shared: number = ties.reduce((sum, tie, i) => sum + tie * links[i]!, 0);
    const spread: number = Math.sqrt(rise! * rise! + run! * run! - 2 * rise! * run! * shared);
    // From under half the mean mass to over twice it.
    for (const mass of [30, 120, 200]) {
      const { cervicaleHeight, sideNeckPointHeight } = estimateHumanMeasures({ stature: table.stature[0]!, mass }, sex);
      const fall: number = cervicaleHeight.value - sideNeckPointHeight.value;
      assert.ok(Math.abs(fall - (back! - side!)) < 3 * spread, `${fall} at ${mass} kg, ${back! - side!} and ${spread} surveyed`);
    }
  });

  test(`a stated bone of a ${sex} person stands beside any flesh`, (): void => {
    const [breadth, spread] = HUMAN_MEASURE_TABLE[sex].biacromialBreadth;
    const [mass] = HUMAN_MEASURE_TABLE[sex].mass;
    const wide: number = breadth! + 5 * spread!;
    assert.deepEqual(estimateHumanMeasures({ biacromialBreadth: wide, mass: 3 * mass! }, sex).biacromialBreadth, { value: wide, deviation: 0 });
  });

  test(`the face of a ${sex} person grows with the stature below the smallest adult`, (): void => {
    const { stature: [tall, run], faceWidth: [broad, spread] } = HUMAN_MEASURE_TABLE[sex];
    const face = (stature: number): number => estimateHumanMeasures({ stature }, sex).faceWidth.value;
    // Girth and breadth against those at 18 years, and what a mean may miss. Someone as tall as at 12 years may be a small adult as well,
    // whose face is broader, so there the estimate stays within one spread.
    for (const [years, growth, off] of [[3, 0, 0.015], [8, 1, 0.015], [12, 2, spread! / broad!]] as const) {
      const [stature, measured]: readonly [number, number] = GROWTH[sex][growth]!;
      const drawn: number = face(stature * tall!) / broad!;
      assert.ok(Math.abs(drawn - measured) < off, `${years} years: ${drawn.toFixed(3)} of the adult breadth, measured ${measured}`);
    }
    // Among adults the breadth follows the stature on one line, and below them it goes on without a jump.
    const edge: number = tall! - HUMAN_MEASURE_EDGE[sex] * run!;
    const line = (stature: number): number => broad! + ((face(tall! + run!) - broad!) * (stature - tall!)) / run!;
    for (const stature of [edge, tall! - run!, tall! + 2 * run!]) assert.ok(nclose(face(stature), line(stature), 1e-9), `${stature}`);
    const falls: number[] = Array.from({ length: 60 }, (_, i) => face(edge + 10 - 10 * i) - face(edge - 10 * i));
    assert.ok(falls.every((fall) => fall > 0 && fall < 1.5), falls.map((fall) => fall.toFixed(2)).join(" "));
  });

  test(`a measure at its own estimate leaves the rest of a ${sex} person as it was`, (): void => {
    const adult: Readonly<Partial<Record<HumanMeasureName, number>>> = {
      stature: HUMAN_MEASURE_TABLE[sex].stature[0]! + 40, hipCircumference: HUMAN_MEASURE_TABLE[sex].hipCircumference[0]! + 50,
    };
    // A small child has less flesh than any surveyed adult, and still no more or less than goes with the bones.
    for (const given of [adult, { stature: 1000 }]) {
      const first: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(given, sex);
      const again: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(
        { ...given, mass: first.mass.value, waistCircumference: first.waistCircumference.value }, sex,
      );
      for (const name of names) assert.ok(nclose(again[name].value, first[name].value, 1e-9), `${name} at ${given.stature}`);
    }
  });
}

test.each([16, 32])("Limit conditioned measure estimates to the stature and leg outputs requested for %d surveys", (count): void => {
  const prepare = prepareHumanMeasureSystem();
  let solves = 0;
  let reads = 0;
  const system: typeof prepare = (sex, sites) => {
    const solve = prepare(sex, sites);
    return (right) => {
      ++solves;
      const answer = solve(right);
      const measured = answer.slice();
      answer.forEach((value, i) => Object.defineProperty(measured, i, { get() { ++reads; return value; } }));
      return measured;
    };
  };
  const names = ["inseam", "ankleHeight", "midpatellaHeight"] as const;
  let held = 0;
  for (let i = 0; i < count; ++i) {
    const sex = i % 2 ? "male" : "female";
    const age = i % 3 ? 30 : 12;
    const given = { calfCircumference: 350 + i };
    const stature = estimateHumanMeasures(given, sex, age, system, ["stature"]);
    const expected = estimateHumanMeasures(given, sex, age);
    assert.equal(stature.stature.value, expected.stature.value);
    for (const known of [{ stature: 1650 + i }, { stature: 1650 + i, mass: 65 + i }]) {
      // Outside the conditional survey the measured mass moves the
      // inseam, while the bone heights require a second, held solution.
      if (known.mass !== undefined) {
        const { mass, stature } = HUMAN_MEASURE_ROWS[sex].byName;
        const correlation = mass.loadings.reduce((sum, x, k) => sum + x * stature.loadings[k]!, 0);
        const mean = mass.mean + correlation * mass.spread * (known.stature - stature.mean) / stature.spread;
        const bound = HUMAN_MEASURE_EDGE[sex] * mass.spread * Math.sqrt(1 - correlation * correlation);
        if (Math.abs(known.mass - mean) > bound) ++held;
      }
      const legs = estimateHumanMeasures(known, sex, undefined, system, names);
      const full = estimateHumanMeasures(known, sex);
      for (const name of names) assert.equal(legs[name].value, full[name].value);
    }
  }
  const width = HUMAN_MEASURE_ROWS.female.byName.stature.loadings.length;
  assert.equal(held, count === 16 ? 0 : 4);
  assert.deepEqual({ reads, ordinary: solves - held }, { reads: 7 * count * width, ordinary: 3 * count });
  // An extreme mass must still carry the knee's excess to the lower thigh.
  const heavy = { stature: 1700, mass: 180 };
  const wanted = ["lowerThighCircumference", "mass"] as const;
  const full = estimateHumanMeasures(heavy, "male");
  const selected = estimateHumanMeasures(heavy, "male", undefined, system, wanted);
  assert.deepEqual(Object.keys(selected), wanted);
  for (const name of wanted) assert.deepEqual(selected[name], full[name]);
});
