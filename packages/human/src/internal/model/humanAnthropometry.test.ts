import assert from "node:assert/strict";

import type { IAutoMovieHumanError, IAutoMovieHumanSurveyPrior } from "@automovie/interface";
import { test } from "vitest";

import { humanAnthropometry } from "./humanAnthropometry";
import { humanSkinMeasurements } from "./humanSkinMeasurements";

const prior: IAutoMovieHumanSurveyPrior = { type: "mass", ageYears: 30, massKg: 80 };

test("observations win and absent fields stay missing without a prior", (): void => {
  const result: ReturnType<typeof humanAnthropometry> = humanAnthropometry({
    chestCircumference: 1000,
    kyphoticAngle: 30,
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.chestCircumference, { type: "observed", value: 1000 });
  assert.deepEqual(result.value.kyphoticAngle, { type: "observed", value: 30 });
  assert.equal(result.value.stature.type, "missing");
  assert.equal(result.value.sex.type, "missing");
  assert.deepEqual(humanSkinMeasurements(result.value), { chestCircumference: 1000, kyphoticAngle: 30 });
});

test("survey predictions retain their source and obey population limits", (): void => {
  const result: ReturnType<typeof humanAnthropometry> = humanAnthropometry(
    { sex: "male", stature: 1750, wristCircumference: 171 },
    prior,
  );
  assert.ok(result.success);
  assert.deepEqual(result.value.wristCircumference, { type: "observed", value: 171 });
  assert.equal(result.value.chestCircumference.type, "estimated");
  assert.equal(result.value.chestCircumference.source, "ANSUR 1988 CHEST_CIRC");
  const measures: ReturnType<typeof humanSkinMeasurements> = humanSkinMeasurements(result.value);
  assert.equal(measures.chestCircumference, result.value.chestCircumference.value);
  assert.equal(measures.wristCircumference, 171);
  assert.equal(measures.sex, "male");
  const outside: ReturnType<typeof humanAnthropometry> = humanAnthropometry(
    { sex: "male", stature: 1750 },
    { ...prior, ageYears: 2 },
  );
  assert.ok(outside.success);
  assert.deepEqual(outside.value.chestCircumference, { type: "missing", reason: "age" });
});

test("invalid observations and prior produce independent findings", (): void => {
  const result: ReturnType<typeof humanAnthropometry> = humanAnthropometry(
    { stature: Number.NaN },
    { type: "mass", ageYears: 30, massKg: -1 },
  );
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error: IAutoMovieHumanError): string => error.path), [
    "$.body.anatomy.stature", "$.prior.massKg",
  ]);
});
