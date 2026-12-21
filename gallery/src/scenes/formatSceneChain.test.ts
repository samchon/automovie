import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneBuild } from "./data/SceneBuild";
import { formatSceneChain } from "./formatSceneChain";

test("scene code unwraps a factory's named result before placing its model", (): void => {
  const composition: IPlaygroundComposition = {
    version: 3,
    seed: "racket-source",
    performers: [],
    mutuals: [],
    objects: [SceneBuild.object("racket", "createRacket", "tennis", 0, 0, 0)],
  };
  const code: string = formatSceneChain(composition, {
    rows: {}, mutuals: [], frames: [], formats: [],
  });
  assert.match(code, /const racket = readResult\(archetypes\.AutoMovieArchetypeRacket\.create\(/);
  assert.match(code, /if \(racket === null\) return unavailable\(\);/);
});

test("scene code hands the performance the garment that follows its wearer", (): void => {
  const code: string = formatSceneChain({
    version: 3,
    seed: "garment-source",
    performers: [SceneBuild.person("ana", "f1", 0, 0, 0, [])],
    mutuals: [],
    garments: [
      { subject: "trousers", kind: "trousers", wearer: "ana" },
      { subject: "spare", kind: "trousers", wearer: "missing" },
    ],
  }, { rows: {}, mutuals: [], frames: [], formats: [] });
  assert.match(code, /AutoMovieMotionGarmentPose\.follow\(\{ cloth: trousers, wearer: "ana" \}\)/);
  assert.match(code, /props: \[\.\.\.garments\]/);
  assert.match(code, /"garments\.wearer"/);
  assert.doesNotMatch(code, /cloth: spare/);
});

test("the generated composition admits each fitted piece independently", (): void => {
  const composition: IPlaygroundComposition = {
    version: 3,
    seed: "fitted-costume-source",
    performers: [SceneBuild.person("ser", "m1", 0, 0, 0, [])],
    mutuals: [],
    objects: [
      SceneBuild.fitted("cuirass", "cuirass", "ser"),
      SceneBuild.fitted("helmet", "closedHelmet", "ser", undefined, { thickness: 0.002, pad: 0.015 }),
      SceneBuild.fitted("other-helmet", "closedHelmet", "missing", undefined, { thickness: 0.002, pad: 0.015 }),
    ],
  };
  const code: string = formatSceneChain(composition, {
    rows: {}, mutuals: [], frames: [], formats: [],
  });
  assert.match(code, /const cuirass = readResult\(archetypes\.AutoMovieArchetypeArmour\.create\(/);
  assert.match(code, /const cuirassFitting = cuirass === null \? undefined : readMate\(AutoMovieMotionProp\.wear\(/);
  assert.match(code, /bone: "chest", height: cuirass\.dimensions\.height!/);
  assert.match(code, /const helmetFitting = helmet === null \? undefined : readMate\(AutoMovieMotionProp\.wear\(/);
  assert.match(code, /cuirassFitting === undefined \? null :/);
  assert.match(code, /"worn\.subject"/);
  assert.match(code, /const other_helmet = null;/);
  assert.match(code, /props: props\.filter\(\(prop\): prop is IAutoMovieMotionHumanProp => prop !== null\)/);
});
