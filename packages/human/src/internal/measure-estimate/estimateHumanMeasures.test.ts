import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_BONE_MEASURES } from "./HUMAN_BONE_MEASURES";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";
import { estimateHumanMeasures } from "./estimateHumanMeasures";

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
