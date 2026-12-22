import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneBuild } from "./data/SceneBuild";
import { formatSceneChain } from "./formatSceneChain";

test("scene code emits pure archetype declarations and compiler public-facade calls", (): void => {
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
  assert.match(code, /import \{ AutoMovieCompiler \} from "@automovie\/compiler";/);
  assert.match(code, /const racket = archetypes\.AutoMovieArchetypeRacket\.create\(/);
  assert.match(code, /const racketCompiled = readResult\(compiler\.model\.compile\(racket\)\);/);
  assert.match(code, /if \(racketCompiled === null\) return unavailable\(\);/);
  assert.match(code, /compiler\.replace\(/);
  assert.match(code, /compiler\.motion\.prepare\(input\)/);
  assert.match(code, /reader\.read\(\{ filmSecond: 0 \}\)/);
  assert.match(code, /finally \{\s+compiler\.close\(\);/);
  assert.doesNotMatch(code, /AutoMovieMotionHumanPerformance/);
  assert.doesNotMatch(code, /@automovie\/(geometry|kinematics|physics|human)/);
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
  assert.match(code, /compiler\.model\.product\(bodies\["m1"\]!, \{ type: "measure" \}\)/);
  assert.match(code, /const cuirass = serMeasure === null \? null : archetypes\.AutoMovieArchetypeArmour\.create\(/);
  assert.match(code, /const cuirassFitting = cuirassCompiled === null \? undefined : AutoMovieMotionProp\.wear\(/);
  assert.match(code, /wearer: "ser", bone: "chest", height: cuirassCompiled\.model\.dimensions\.height!/);
  assert.match(code, /const helmetFitting = helmetCompiled === null \? undefined : AutoMovieMotionProp\.wear\(/);
  assert.match(code, /cuirassFitting === undefined \? null :/);
  assert.match(code, /"worn\.subject"/);
  assert.match(code, /const other_helmet = null;/);
  assert.match(code, /props: props\.filter\(\(prop\): prop is IAutoMovieMotionPerformance\.IProp => prop !== null\)/);
});
