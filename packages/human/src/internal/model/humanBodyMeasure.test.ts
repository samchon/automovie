import assert from "node:assert/strict";

import type { IAutoMovieHumanSurveyPrior } from "@automovie/interface";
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
  assert.ok(!humanBodyMeasure({ type: "pair", name: "footLength", left: 240, right: undefined }).success);
  assert.ok(!humanBodyMeasure({ type: "pair", name: "handBreadth", left: 90, right: -1 }).success);
});
