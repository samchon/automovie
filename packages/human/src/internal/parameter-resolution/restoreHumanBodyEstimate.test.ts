import assert from "node:assert/strict";

import type { IAutoMovieHumanError } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";

test("abdominal observations replay under policy six and earlier missing lists are refused", (): void => {
  const given = { sex: "female", stature: 1600, rectusAbdominisThickness: 8 } as const;
  const prior = { type: "mass", massKg: 64, ageYears: 30 } as const;
  const estimate = AutoMovieHumanParameters.estimateBody(given, prior);
  assert.ok(estimate.success);
  const saved = estimate.value;
  assert.equal(saved.schema, 2);
  assert.equal(saved.policy, 6);
  assert.deepEqual(saved.observed, given);
  const key = "abdominalSubcutaneousFatThickness";
  assert.deepEqual(saved.missing.find((item) => item.key === key), { key, reason: "unmodelled" });
  const restored = AutoMovieHumanParameters.restoreBodyEstimate(saved.identity);
  assert.ok(restored.success);
  assert.deepEqual(restored.value, saved);
  const old = AutoMovieHumanParameters.restoreBodyEstimate(JSON.stringify({
    ...JSON.parse(saved.identity), policy: 5, missing: saved.missing.filter((item) => item.key !== key),
  }));
  assert.ok(!old.success);
  assert.equal(old.value, null);
  assert.deepEqual(old.errors.map(({ path }) => path), ["$.policy"]);
  const missing = AutoMovieHumanParameters.estimateBody(given, { ...prior, massKg: 0 });
  assert.ok(!missing.success && missing.value.prior === null);
  assert.deepEqual(missing.value.missing.find((item) => item.key === key), { key, reason: "covariates" });
});

test("zero completed years is named and round-trips exactly", (): void => {
  const result: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(
    { sex: "female", stature: 1600 },
    { type: "mass", massKg: 64, ageYears: -0 },
  );
  assert.ok(result.success);
  assert.equal(result.value.prior?.ageYears, 0);
  assert.deepEqual(result.warnings?.map(({ path }) => path), ["$.prior.ageYears"]);
  const restored: ReturnType<typeof AutoMovieHumanParameters.restoreBodyEstimate> =
    AutoMovieHumanParameters.restoreBodyEstimate(result.value.identity);
  assert.ok(restored.success);
  assert.deepEqual(restored.value, result.value);
});

test("saved survey evidence replays separately from author measurements", (): void => {
  const source: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(
    { sex: "male", stature: 1770, neckCircumference: 388 },
    { type: "bmi", ageYears: 38, bmi: 25 },
  );
  assert.ok(source.success);
  const estimate: AutoMovieHumanParameters.IBodyEstimate = source.value;
  assert.equal(Object.hasOwn(estimate, "anatomy"), false);
  assert.equal(estimate.observed.neckCircumference, 388);
  assert.equal(estimate.observed.waistCircumference, undefined);
  assert.ok(estimate.inferred.some((item: AutoMovieHumanParameters.IPrediction): boolean => item.key === "waistCircumference"));
  const restored: ReturnType<typeof AutoMovieHumanParameters.restoreBodyEstimate> =
    AutoMovieHumanParameters.restoreBodyEstimate(estimate.identity);
  assert.ok(restored.success);
  assert.deepEqual(restored.value, estimate);
  assert.notEqual(restored.value.inferred, estimate.inferred);
  assert.equal(AutoMovieHumanParameters.restore(estimate.identity).success, false);
  const saved: Omit<AutoMovieHumanParameters.IBodyEstimate, "identity"> = JSON.parse(estimate.identity);
  for (const field of ["schema", "policy"] as const) {
    const result: ReturnType<typeof AutoMovieHumanParameters.restoreBodyEstimate> =
      AutoMovieHumanParameters.restoreBodyEstimate(
        JSON.stringify({ ...saved, [field]: saved[field] + 1 }),
      );
    assert.equal(result.success, false);
    assert.equal(result.errors[0]!.path, `$.${field}`);
  }
  for (const changed of [
    { ...saved, inferred: [] },
    { ...saved, missing: [] },
    { ...saved, observed: { ...saved.observed, sex: "unknown" } },
    { ...saved, prior: { ...saved.prior, massKg: 78 } },
    { ...saved, prior: { ...saved.prior, bmi: 27 } },
  ])
    assert.equal(AutoMovieHumanParameters.restoreBodyEstimate(JSON.stringify(changed)).success, false);
});

test("replay identifies each invalid observation and rejects extra document fields", (): void => {
  const estimated: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(
    { sex: "male", stature: 1750 },
    { type: "mass", ageYears: 35, massKg: 80 },
  );
  assert.ok(estimated.success);
  const saved: Omit<AutoMovieHumanParameters.IBodyEstimate, "identity"> = JSON.parse(estimated.value.identity);
  const observed: Record<string, unknown> = {
    ...saved.observed, stature: "1700", waistBreadth: 300, waistDepth: 200,
    waistCircumference: 700, unknown: true,
  };
  const result: ReturnType<typeof AutoMovieHumanParameters.restoreBodyEstimate> =
    AutoMovieHumanParameters.restoreBodyEstimate(JSON.stringify({ ...saved, observed }));
  assert.equal(result.success, false);
  const paths: string[] = result.errors.map((error: IAutoMovieHumanError): string => error.path);
  assert.deepEqual(paths, ["$.observed.stature", "$.observed.waistCircumference", "$.observed.unknown"]);
  for (const error of result.errors) assert.ok(error.fix.includes(error.path));
  const independent: ReturnType<typeof AutoMovieHumanParameters.restoreBodyEstimate> =
    AutoMovieHumanParameters.restoreBodyEstimate(JSON.stringify({
      ...saved,
      observed,
      prior: { type: "mass", ageYears: "bad", massKg: -1, bmi: 20 },
      extra: 0,
    }));
  assert.equal(independent.success, false);
  assert.deepEqual(
    independent.errors.map((error: IAutoMovieHumanError): string => error.path),
    [...paths, "$.prior.ageYears", "$.prior.massKg", "$.prior.bmi", "$.extra"],
  );
  for (const changed of [
    { ...saved, extra: "unrecognized" },
    { ...saved, prior: { ...saved.prior, ageYears: "35" } },
    { ...saved, prior: { ...saved.prior, extra: true } },
    { ...saved, inferred: [{ ...saved.inferred[0], extra: true }, ...saved.inferred.slice(1)] },
  ])
    assert.equal(AutoMovieHumanParameters.restoreBodyEstimate(JSON.stringify(changed)).success, false);
});


test("a failed replay keeps warnings already known under the current policy", (): void => {
  const result = AutoMovieHumanParameters.estimateBody(
    { sex: "female", stature: 1000, acrossBackShoulderWidth: 240 },
    { type: "mass", massKg: 20, ageYears: 0 },
  );
  assert.ok(result.success);
  const saved = JSON.parse(result.value.identity);
  const previous = AutoMovieHumanParameters.restoreBodyEstimate(JSON.stringify({ ...saved, policy: 4 }));
  assert.ok(!previous.success);
  assert.equal(previous.errors[0]!.path, "$.policy");
  const restored = AutoMovieHumanParameters.restoreBodyEstimate(result.value.identity);
  assert.ok(restored.success && restored.warnings?.length);
  for (const changed of [
    { ...saved, observed: { ...saved.observed, waistDepth: 0 } },
    { ...saved, inferred: [] },
  ]) {
    const invalid = AutoMovieHumanParameters.restoreBodyEstimate(JSON.stringify(changed));
    assert.ok(!invalid.success);
    assert.equal(invalid.value, null);
    assert.deepEqual(invalid.warnings, restored.warnings);
  }
});
