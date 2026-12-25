import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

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

  test(`a measure at its own estimate leaves the rest of a ${sex} person as it was`, (): void => {
    const given: Readonly<Partial<Record<HumanMeasureName, number>>> = {
      stature: HUMAN_MEASURE_TABLE[sex].stature[0]! + 40, hipCircumference: HUMAN_MEASURE_TABLE[sex].hipCircumference[0]! + 50,
    };
    const first: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(given, sex);
    const again: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(
      { ...given, waistCircumference: first.waistCircumference.value }, sex,
    );
    for (const name of names) assert.ok(nclose(again[name].value, first[name].value, 1e-9), name);
  });
}
