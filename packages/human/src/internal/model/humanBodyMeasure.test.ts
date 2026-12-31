import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";

import type { IAutoMovieHumanInput, IAutoMovieHumanSurveyPrior } from "@automovie/interface";
import { test } from "vitest";

import { estimateHumanBody } from "../parameter-resolution/estimateHumanBody";
import { humanAnthropometry } from "./humanAnthropometry";
import { humanBodyMeasure } from "./humanBodyMeasure";

test("armour reads measured radii without requiring an admissible survey or skeleton", (): void => {
  const tape = humanBodyMeasure({
    type: "tape", name: "forearmRadius", anatomy: { forearmCircumference: 240 },
  });
  assert.ok(tape.success && Math.abs(tape.value - 0.03819718634205488) < Number.EPSILON);
  const likely = humanBodyMeasure({
    type: "tape", name: "forearmRadius", anatomy: { stature: 1750, sex: "male" },
    prior: { type: "mass", massKg: 80, ageYears: 30 },
  });
  assert.ok(likely.success && likely.value > 0.035 && likely.value < 0.055);
  const stature = humanBodyMeasure({ type: "tape", name: "stature", anatomy: { stature: 1750 } });
  assert.ok(stature.success && stature.value === 1.75);
  const forearm = {
    type: "joint", name: "forearm",
    stations: [
      { joint: "leftLowerArm", point: { x: 0, y: 1300, z: 300 }, frame: "forward-up-left-mm", source: "fixture" },
      { joint: "leftHand", point: { x: 0.6, y: 1.3, z: 0 }, frame: "left-up-forward-m", source: "fixture" },
      { joint: "rightLowerArm", point: { x: -0.3, y: 1.3, z: 0 }, frame: "left-up-forward-m", source: "fixture" },
      { joint: "rightHand", point: { x: -0.5, y: 1.3, z: 0 }, frame: "left-up-forward-m", source: "fixture" },
    ],
  } as const;
  const length = humanBodyMeasure(forearm);
  assert.ok(length.success && Math.abs(length.value - 0.25) < Number.EPSILON);
  assert.ok(!humanBodyMeasure({ ...forearm, stations: forearm.stations.slice(1) }).success);
  assert.ok(!humanBodyMeasure({ ...forearm, stations: [...forearm.stations, forearm.stations[0]] }).success);
});

test("a girth of the person gives the radius of a round limb or neck", (): void => {
  for (const [name, field] of [
    ["neckRadius", "neckCircumference"], ["upperArmRadius", "axillaryArmCircumference"], ["shankRadius", "calfCircumference"],
  ] as const) {
    const read = humanBodyMeasure({ type: "tape", name, anatomy: { [field]: 100 * Math.PI } });
    assert.ok(read.success && Math.abs(read.value - 0.05) < 1e-12, name);
  }
});

test("a single prediction agrees with all of them and an age beyond the survey is named", (): void => {
  const prior: IAutoMovieHumanSurveyPrior = { type: "mass", ageYears: 30, massKg: 68 };
  const anatomy = { sex: "female", stature: 1630 } as const;
  const all = humanAnthropometry(anatomy, prior);
  assert.ok(all.success && all.value.calfCircumference.type === "estimated");
  const one = estimateHumanBody(anatomy, prior, undefined, "calfCircumference");
  assert.ok(one.success);
  assert.deepEqual(one.value.inferred.map((item) => item.key), ["calfCircumference"]);
  assert.deepEqual(one.value.missing, []);
  const radius = humanBodyMeasure({ type: "tape", name: "shankRadius", anatomy, prior });
  assert.ok(radius.success);
  assert.ok(Math.abs(2000 * Math.PI * radius.value - all.value.calfCircumference.value) < 1e-12);
  const child = humanBodyMeasure({
    type: "tape", name: "shankRadius", anatomy, prior: { ...prior, ageYears: 9 },
  });
  assert.ok(child.success && child.value === radius.value);
  assert.ok(child.warnings?.some((warning) => warning.path === "$.prior.ageYears"));
  assert.ok(!humanBodyMeasure({ type: "tape", name: "chestBreadth", anatomy: {}, prior }).success);
});

test("hip height needs both centres, without axes, calipers or a mass", (): void => {
  const left = { joint: "leftUpperLeg", frame: "left-up-forward-m", source: "fixture",
    point: { x: 0.1, y: 1, z: 0 } } as const;
  const right = { joint: "rightUpperLeg", frame: "forward-up-left-mm", source: "fixture",
    point: { x: 0, y: 900, z: -100 } } as const;
  const read = humanBodyMeasure({ type: "joint", name: "hipHeight", stations: [left, right] });
  assert.ok(read.success && Math.abs(read.value - 0.95) < Number.EPSILON);
  for (const stations of [[left], [left, { ...right, source: " " }], [left, { ...right, point: undefined }]])
    assert.ok(!humanBodyMeasure({ type: "joint", name: "hipHeight", stations }).success);
});

test("a number that no field admits leaves the answer to the rest, with a warning", (): void => {
  const foot = humanBodyMeasure({ type: "pair", name: "footLength", left: 240, right: undefined });
  assert.ok(foot.success && foot.value === 0.24);
  assert.deepEqual(foot.warnings?.map(({ path }) => path), ["$.parameters.extremities.feet.right.footLength"]);
  const hand = humanBodyMeasure({ type: "pair", name: "handBreadth", left: 90, right: -1 });
  assert.ok(hand.success && hand.value === 0.09);
  assert.deepEqual(hand.warnings?.map(({ value }) => value), [-1]);
  const neither = humanBodyMeasure({ type: "pair", name: "footLength", left: undefined, right: -1 });
  assert.ok(!neither.success && neither.errors.length === 1 && neither.warnings?.length === 2);

  const prior: IAutoMovieHumanSurveyPrior = { type: "mass", ageYears: 30, massKg: 68 };
  const anatomy = { sex: "female", stature: 1630 } as const;
  const likely = humanBodyMeasure({ type: "tape", name: "shankRadius", anatomy, prior });
  const read = humanBodyMeasure({ type: "tape", name: "shankRadius", anatomy: { ...anatomy, calfCircumference: -5 }, prior });
  assert.ok(likely.success && read.success && read.value === likely.value);
  assert.ok(read.warnings?.some(({ path }) => path === "$.body.anatomy.calfCircumference"));

  const mass = humanBodyMeasure({ type: "mass", massKg: 68, prior: undefined, stature: -1 });
  assert.ok(mass.success && mass.value === 68 && mass.warnings?.length === 1);
});

test("a body mass index uses millimetres and a stated mass still receives the prior notice", (): void => {
  const prior = { type: "bmi", ageYears: 25, bmi: 25 } as const;
  const fromIndex = humanBodyMeasure({ type: "mass", massKg: undefined, prior, stature: 1600 });
  assert.ok(fromIndex.success && fromIndex.value === 64 && !fromIndex.warnings?.length);
  const stated = humanBodyMeasure({ type: "mass", massKg: 64, prior, stature: 1600 });
  assert.ok(stated.success && stated.value === 64 && stated.warnings?.length === 1);
});


test("a tape preserves estimation warnings alongside rejected independent fields", (): void => {
  const prior = { type: "mass", ageYears: 0, massKg: 68 } as const;
  const anatomy = { sex: "female", stature: 1630 } as const;
  const expected = humanBodyMeasure({ type: "tape", name: "shankRadius", anatomy, prior });
  const result = humanBodyMeasure({ type: "tape", name: "shankRadius", anatomy: { ...anatomy, waistDepth: 0 }, prior });
  assert.ok(expected.success && result.success);
  assert.equal(result.value, expected.value);
  assert.deepEqual(result.warnings?.map(({ path }) => path), ["$.body.anatomy.waistDepth", "$.prior.ageYears"]);
  const absent = humanBodyMeasure({ type: "tape", name: "shankRadius", anatomy: { waistDepth: 0 }, prior });
  assert.ok(!absent.success);
  assert.deepEqual(absent.errors.map(({ path }) => path), ["$.body.anatomy.waistDepth"]);
  assert.deepEqual(absent.warnings?.map(({ path }) => path), ["$.prior.ageYears"]);
});

test.each([16, 32])("Restore the admitted calf prior when an invalid tape becomes absent through %d edits", (count): void => {
  const compiler = new AutoMovieCompiler();
  const subject = { target: "human", id: "calf" } as const;
  const anatomy = { sex: "female", stature: 1630 } as const;
  const person = (massKg: number, calfCircumference: number): IAutoMovieHumanInput => ({
    type: "human", id: subject.id, prior: { type: "mass", ageYears: 30, massKg },
    parameters: { body: { anatomy: { ...anatomy, calfCircumference } } },
  });
  const read = () => compiler.model.product(subject, { type: "bodyMeasure", name: "shankRadius" });
  try {
    assert.ok(compiler.add(person(68, -5)).success);
    for (let i = 0; i < count; ++i) {
      const massKg = 68 + i;
      if (i) assert.ok(compiler.update(person(massKg, -5)).success);
      const expected = humanBodyMeasure({
        type: "tape", name: "shankRadius", anatomy, prior: { type: "mass", ageYears: 30, massKg },
      });
      const result = read();
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      assert.ok(expected.success);
      assert.equal(result.value, expected.value);
      assert.equal(result.warnings?.filter((notice) => notice.path.endsWith("calfCircumference")).length, 1);
    }
    assert.ok(compiler.update(person(80, 360)).success);
    const direct = read();
    assert.ok(direct.success && Math.abs(direct.value - 0.36 / (2 * Math.PI)) < Number.EPSILON);
    assert.ok(!direct.warnings?.length);
  } finally {
    compiler.close();
  }
});
