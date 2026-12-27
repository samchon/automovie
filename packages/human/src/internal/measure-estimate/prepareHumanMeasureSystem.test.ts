import assert from "node:assert/strict";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_MEASURE_ROWS } from "./HUMAN_MEASURE_ROWS";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";
import { estimateHumanMeasures } from "./estimateHumanMeasures";
import { prepareHumanMeasureSystem } from "./prepareHumanMeasureSystem";
import { readHumanMeasures } from "./readHumanMeasures";

test("both populations keep the original order and variance of every measure", (): void => {
  for (const sex of ["female", "male"] as const) {
    const { rows, byName } = HUMAN_MEASURE_ROWS[sex];
    assert.deepEqual(rows.map(({ name }) => name), Object.keys(HUMAN_MEASURE_TABLE[sex]));
    for (const row of rows) {
      const [mean, spread, ...loadings] = HUMAN_MEASURE_TABLE[sex][row.name];
      assert.equal(row, byName[row.name]);
      assert.deepEqual(row.loadings, loadings);
      assert.deepEqual([row.mean, row.spread], [mean, spread]);
      assert.equal(row.own, Math.max(0.005, 1 - loadings.reduce((sum, one) => sum + one * one, 0)));
      assert.ok(Object.isFrozen(row) && Object.isFrozen(row.loadings));
    }
  }
});

test("the shoulder and its estimate have one factor until a site or the population changes", (): void => {
  const prepare = prepareHumanMeasureSystem();
  const factors = new Set<ReturnType<typeof prepare>>();
  const system: typeof prepare = (sex, sites) => {
    const solve = prepare(sex, sites);
    factors.add(solve);
    return solve;
  };
  const known = readHumanMeasures({ body: { anatomy: { sex: "female", stature: 1630, acrossBackShoulderWidth: 410 } } }, { system });
  assert.ok(known.biacromialBreadth);
  for (const sex of ["female", "male"] as const) {
    const shared = estimateHumanMeasures(known, sex, undefined, system);
    assert.deepEqual(shared, estimateHumanMeasures(known, sex));
    assert.equal(factors.size, sex === "female" ? 1 : 2);
  }
  estimateHumanMeasures({ ...known, mass: 70 }, "male", undefined, system);
  assert.equal(factors.size, 3);
  const resized = { ...known, mass: 74 };
  const changed = estimateHumanMeasures(resized, "male", undefined, system);
  assert.deepEqual(changed, estimateHumanMeasures(resized, "male"));
  assert.equal(factors.size, 3);

  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const rejected = readHumanMeasures({
    body: { anatomy: { sex: "female", stature: 1630, cervicaleHeight: 1400, acromialHeight: 1350, acrossBackShoulderWidth: 1 } },
  }, { system, notes });
  assert.deepEqual(notes.map(({ contract }) => contract), ["acrossBackShoulderWidth"]);
  assert.equal(rejected.biacromialBreadth, undefined);
  // Both heights fix the entire drop. Rejecting this chord needs zero
  // factors, and the subsequent estimate still needs exactly one.
  assert.equal(factors.size, 3);
  assert.deepEqual(estimateHumanMeasures(rejected, "female", undefined, system), estimateHumanMeasures(rejected, "female"));
  assert.equal(factors.size, 4);
  // With one height unknown the failed inversion and the estimate have
  // different conditioning sets, and each needs its own factor.
  const partial = readHumanMeasures({
    body: { anatomy: { sex: "female", stature: 1630, cervicaleHeight: 1550, acrossBackShoulderWidth: 1 } },
  }, { system, notes });
  assert.equal(partial.biacromialBreadth, undefined);
  assert.equal(factors.size, 5);
  assert.deepEqual(estimateHumanMeasures(partial, "female", undefined, system), estimateHumanMeasures(partial, "female"));
  assert.equal(factors.size, 6);
});

test("a repeated conditioning set is read only for equality and never kept by reference", (): void => {
  const prepare = prepareHumanMeasureSystem();
  for (const size of [1, 2]) {
    let reads: number = 0;
    const names: HumanMeasureName[] = ["stature", "mass"];
    const sites: HumanMeasureName[] = [];
    for (let i: number = 0; i < size; ++i)
      Object.defineProperty(sites, i, { get(): HumanMeasureName { ++reads; return names[i]!; } });
    const first = prepare("female", sites);
    // One pass for the matrix and one for the snapshot. The same sites with
    // another right side need only the comparison and no matrix entries.
    assert.equal(reads, 2 * size);
    const rhs: number[] = Array.from({ length: 12 }, (_, i) => i + 1);
    const answer = first(rhs);
    assert.equal(prepare("female", sites), first);
    assert.deepEqual(first(rhs.map((value) => 2 * value)), answer.map((value) => 2 * value));
    assert.equal(reads, 3 * size);
    names[0] = "kneeCircumference";
    const edited = prepare("female", sites);
    assert.notEqual(edited, first);
    assert.notDeepEqual(edited(rhs), answer);
    assert.deepEqual(first(rhs), answer);
    names[0] = "stature";
    assert.deepEqual(prepare("female", sites)(rhs), answer);
  }
});

test("one stated stature shifts the population mass by its survey covariance", (): void => {
  // ANSUR 1988, female mean and one standard deviation in mm. With one
  // observation the conditional mean needs no matrix factorization as an oracle.
  const { mass } = estimateHumanMeasures({ stature: 1629.4 + 63.6 }, "female");
  const link: number = HUMAN_MEASURE_TABLE.female.stature.slice(2)
    .reduce((sum, loading, i) => sum + loading * HUMAN_MEASURE_TABLE.female.mass[i + 2]!, 0);
  assert.ok(Math.abs(mass.value - (62 + 8.35 * link)) < 1e-9);
});
