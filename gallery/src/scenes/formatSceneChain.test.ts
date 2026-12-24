import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneBuild } from "./data/SceneBuild";
import { sewnTrousers } from "./data/sewnTrousers";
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
    rows: {}, mutuals: [],
  });
  assert.match(code, /import \{ AutoMovieCompiler \} from "@automovie\/compiler";/);
  assert.match(code, /const racket = archetypes\.AutoMovieArchetypeRacket\.create\(/);
  assert.match(code, /const racketCompiled = readResult\(compiler\.model\.compile\(racket\)\);/);
  assert.match(code, /if \(racketCompiled === null\) return unavailable\(\);/);
  assert.match(code, /compiler\.replace\(/);
  assert.match(code, /compiler\.motion\.author\.prepare\(input\)/);
  assert.match(code, /reader\.read\(\{ filmSecond: 0 \}\)/);
  assert.match(code, /finally \{\s+compiler\.close\(\);/);
  assert.doesNotMatch(code, /AutoMovieMotionHumanPerformance/);
  assert.doesNotMatch(code, /@automovie\/(geometry|kinematics|physics|human)/);
});

test("scene code names a saved form by the parameter its producer takes", (): void => {
  const { object } = SceneBuild;
  const code: string = formatSceneChain({
    version: 3,
    seed: "selector-source",
    performers: [],
    mutuals: [],
    objects: [
      object("racket", "createRacket", "tennis", 0, 0),
      object("map", "createPaper", "foldedMap", 0, 1),
      object("line", "createCord", "rope", 0, 2),
    ],
  }, { rows: {}, mutuals: [] });
  assert.match(code, /const racket = \S+\(\{ kind: "tennis"/);
  assert.match(code, /const map = \S+\(\{ format: "foldedMap"/);
  assert.match(code, /const line = \S+\(\{ model: "rope"/);
});

test("scene code prints a sheathed blade, a mounted prop and an aperture by the parts that carry them", (): void => {
  const { object, person, seated } = SceneBuild;
  const code: string = formatSceneChain({
    version: 3,
    seed: "carried-source",
    performers: [{
      ...person("ana", "f1", 0, 0, 0, []),
      actions: [{ name: "enter", params: { through: { $aperture: "car", id: "door" } } }],
    }],
    mutuals: [],
    objects: [
      object("scabbard", "createHolster", "scabbard", 0, 1),
      seated("blade", "longsword", "scabbard"),
      object("hub", "createWheelHub", undefined, 0, 2),
      {
        ...object("wheel", "createServiceWheel", undefined, 0, 2),
        mounted: {
          prop: "hub",
          point: "mount",
          offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      },
    ],
  }, { rows: {}, mutuals: [] });
  assert.match(code, /mate: AutoMovieMotionProp\.sheathe\("scabbard", "blade",/);
  assert.match(code, /mounted: \{\s*prop: "hub",\s*point: "mount",/);
  assert.match(code, /through: AutoMovieMotionHumanObject\.aperture\("car", "door"\)/);
});

test("scene code prints each track, its cues and a shared act as the chain takes them", (): void => {
  const { act, person } = SceneBuild;
  const row = { expression: "AutoMovieMotionHumanEveryday.stand", public: true };
  const code: string = formatSceneChain({
    version: 3,
    seed: "chain-source",
    performers: [
      person("ana", "f1", 0, 0, 0, [
        { ...act("stand", { hold: 1 }), anchor: "offer", over: [act("stand", { hold: 2 })] },
      ]),
      person("ben", "m1", 0, 1, 180, [
        { ...act("stand", { hold: 3 }), until: { type: "event", event: "settled" },
          sync: { of: "offer", event: "end", offset: 0.5, align: "settled" } },
      ]),
      person("cat", "f1", 2, 0, 0, [act("stand", { hold: 4 })]),
      person("dan", "m1", 3, 0, 0, []),
    ],
    mutuals: [{ name: "handshake", cast: { first: "ana", second: "ben" }, params: {} }],
  }, {
    rows: { stand: row },
    mutuals: [[
      { subject: "ana", id: "shake-first", role: "first", act: { name: "stand", params: { hold: 5 } } },
      { subject: "ben", id: "shake-second", role: "second", act: { name: "stand", params: { hold: 6 } } },
    ]],
  });
  assert.match(code, /const ana = AutoMovieMotionHumanChain\.subject\("ana", location\)/);
  assert.match(code, /\.play\(\{ \.\.\.AutoMovieMotionHumanEveryday\.stand\(\{ hold: 1 \}\), id: "offer" \}\)/);
  assert.match(code, /\.over\(AutoMovieMotionHumanEveryday\.stand\(\{ hold: 2 \}\)\);/);
  // A cut at the action's own event names the action by the id it states.
  const [, own] = /hold: 3 \}\), id: "([^"]+)" \}/.exec(code) ?? [];
  assert.ok(own !== undefined && code.includes(`anchor: "${own}"`));
  assert.match(code, /\.sync\(\{\s+type: "instant",\s+performer: "ana",\s+anchor: "offer",\s+name: "end",\s+offset: 0\.5,?\s+\}, "settled"\);/);
  assert.match(code, /const \[anaShared, benShared\] = AutoMovieMotionHumanChain\.together\(\[/);
  assert.match(code, /\{ chain: ana, playing: \{ \.\.\.AutoMovieMotionHumanEveryday\.stand\(\{ hold: 5 \}\), id: "shake-first", role: "first" \} \}/);
  // Cat takes no part, yet the act waits for Cat's track as well.
  assert.match(code, /const before0 = \[ana, ben, cat\]\.flatMap/);
  assert.match(code, /id: "ana", .*actions: anaShared\.actions \}/);
  assert.match(code, /id: "cat", .*actions: cat\.actions \}/);
  assert.match(code, /id: "dan", .*actions: \[\] \}/);
});

test("scene code prints a cut at a share of its action as the chain takes it", (): void => {
  const { act, person } = SceneBuild;
  const code: string = formatSceneChain({
    version: 3,
    seed: "share-source",
    performers: [
      person("ana", "f1", 0, 0, 0, [{ ...act("stand", { hold: 1 }), until: { type: "share", ratio: 0.5 } }]),
    ],
    mutuals: [],
  }, {
    rows: { stand: { expression: "AutoMovieMotionHumanEveryday.stand", public: true } },
    mutuals: [],
  });
  assert.match(code, /\.play\(AutoMovieMotionHumanEveryday\.stand\(\{ hold: 1 \}\)\)\s*\.until\(\{\s*type: "share",\s*ratio: 0\.5,?\s*\}\)/);
});

test("scene code lists an overlay of several acts in order, one over another by its name", (): void => {
  const { act, person } = SceneBuild;
  type Act = IPlaygroundComposition.IAction;
  const inner: Act[] = [act("stand", { hold: 2 }), act("stand", { hold: 3 })];
  const first: Act = { ...act("stand", { hold: 1 }), anchor: "first", over: inner };
  const last: Act = { ...act("stand", { hold: 4 }), sync: { of: "carrier", event: "end", align: "settled" } };
  const carrier: Act = { ...act("stand", { hold: 9 }), anchor: "carrier", over: [first, last] };
  const code: string = formatSceneChain({
    version: 3,
    seed: "overlay-source",
    performers: [{ ...person("ana", "f1", 0, 0, 0, []), actions: [carrier] }],
    mutuals: [],
  }, {
    rows: { stand: { expression: "AutoMovieMotionHumanEveryday.stand", public: true } },
    mutuals: [],
  });
  const [, listed] = /\.over\(\[([\s\S]*?)\n\s*\]\);/.exec(code) ?? [];
  assert.ok(listed !== undefined, code);
  const flat: string = listed.replace(/\s+/gu, " ");
  assert.deepEqual([...flat.matchAll(/hold: (\d)/gu)].map(([, hold]) => hold), ["1", "2", "3", "4"]);
  assert.match(flat, /hold: 2 \}\), id: "stand-cut-1", overlay: "first" \}/);
  assert.match(flat, /hold: 3 \}\), id: "stand-cut-2", overlay: "first", at: \{[^}]*anchor: "stand-cut-1"[^}]*name: "end"/);
  assert.match(flat, /hold: 4 \}\), pins: \[ ?\{ name: "settled", at: \{[^}]*anchor: "carrier"/);
  assert.doesNotMatch(code, /overlay\) =>/);
});

test("scene code hands the performance the garments that follow a person and a thing", (): void => {
  const tape: Parameters<typeof sewnTrousers>[2] = {
    waist: 0.8, waistHeight: 1.05, hip: 1, waistToSeat: 0.2, crotchFront: 0.32, crotchBack: 0.38,
    glutealFurrow: 0.8, inseam: 0.76, thigh: 0.56, knee: 0.38, kneeHeight: 0.47, heel: 0.33,
  };
  const code: string = formatSceneChain({
    version: 3,
    seed: "garment-source",
    performers: [SceneBuild.person("ana", "f1", 0, 0, 0, [])],
    mutuals: [],
    objects: [SceneBuild.object("racket", "createRacket", "tennis", 2, 3, 0)],
    garments: [
      sewnTrousers("trousers", "ana", tape),
      sewnTrousers("cover", "racket", tape),
      sewnTrousers("spare", "missing", tape),
    ],
  }, { rows: {}, mutuals: [] });
  assert.match(code, /AutoMovieMotionGarmentPose\.follow\(\{ cloth: trousers, wearer: "ana" \}\)/);
  assert.match(code, /id: "cover", location, frame: \{ position: \{ x: 2, y: 0, z: 3 \}.*follow\(\{ cloth: cover, wearer: "racket" \}\)/);
  assert.match(code, /declare const trousers: IAutoMovieMotionGarmentFit;/);
  assert.match(code, /props: \[\.\.\.props, \.\.\.garments\]/);
  assert.match(code, /"garments\.wearer"/);
  assert.doesNotMatch(code, /cloth: spare/);
});

test("the generated source builds a piece over another one to its outside", (): void => {
  const code: string = formatSceneChain({
    version: 3,
    seed: "layered-costume-source",
    performers: [SceneBuild.person("ser", "m1", 0, 0, 0, [])],
    mutuals: [],
    objects: [SceneBuild.fitted("mail", "mail", "ser"), SceneBuild.fitted("cuirass", "cuirass", "ser")],
  }, { rows: {}, mutuals: [] });
  assert.match(code, /const mail = serMeasure === null \? null : /);
  assert.match(code, /const cuirassMeasure = serMeasure === null \|\| mailCompiled === null \? null : over\(serMeasure, mailCompiled\.model\.dimensions\);/);
  assert.match(code, /const cuirass = cuirassMeasure === null \? null : /);
  assert.match(code, /function over\(body: IAutoMovieBodyMeasure/);
  assert.doesNotMatch(code, /two fitted pieces/);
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
    rows: {}, mutuals: [],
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
