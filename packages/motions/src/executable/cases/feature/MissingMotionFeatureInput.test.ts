import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { affordanceFeatures } from "./affordanceFeatures";
import { apparatusFeatures } from "./apparatusFeatures";
import { archeryFeatures } from "./archeryFeatures";
import { armWrestleFeatures } from "./armWrestleFeatures";
import { barFeatures } from "./barFeatures";
import { benchFeatures } from "./benchFeatures";
import { bladeFeatures } from "./bladeFeatures";
import { bringFeatures } from "./bringFeatures";
import { carrierFeatures } from "./carrierFeatures";
import { carrierTakeFeatures } from "./carrierTakeFeatures";
import { carryingFeatures } from "./carryingFeatures";
import { catchFeatures } from "./catchFeatures";
import { checkMotionFeatureCase } from "./checkMotionFeatureCase";
import { climbFeatures } from "./climbFeatures";
import { crossbowFeatures } from "./crossbowFeatures";
import { crouchFeatures } from "./crouchFeatures";
import { custodyFeatures } from "./custodyFeatures";
import { dartFeatures } from "./dartFeatures";
import { dogPartnerFeatures } from "./dogPartnerFeatures";
import { dressFeatures } from "./dressFeatures";
import { exchangeFeatures } from "./exchangeFeatures";
import { faceRestFeatures } from "./faceRestFeatures";
import { fastenFeatures } from "./fastenFeatures";
import { fingerFeatures } from "./fingerFeatures";
import { firearmFeatures } from "./firearmFeatures";
import { floorFeatures } from "./floorFeatures";
import { gazeFeatures } from "./gazeFeatures";
import { gestureFeatures } from "./gestureFeatures";
import { golfFeatures } from "./golfFeatures";
import { grapplingFeatures } from "./grapplingFeatures";
import { groupFeatures } from "./groupFeatures";
import { handlingFeatures } from "./handlingFeatures";
import { helmetFeatures } from "./helmetFeatures";
import { householdFeatures } from "./householdFeatures";
import { jacketFeatures } from "./jacketFeatures";
import { jugglingFeatures } from "./jugglingFeatures";
import { jumpFeatures } from "./jumpFeatures";
import { leadFeatures } from "./leadFeatures";
import { mannerFeatures } from "./mannerFeatures";
import { martialArtFeatures } from "./martialArtFeatures";
import { matFeatures } from "./matFeatures";
import { medalFeatures } from "./medalFeatures";
import { musicFeatures } from "./musicFeatures";
import { percussionFeatures } from "./percussionFeatures";
import { playFeatures } from "./playFeatures";
import { pourFeatures } from "./pourFeatures";
import { propCueFeatures } from "./propCueFeatures";
import { reachArmFeatures } from "./reachArmFeatures";
import { reachFeatures } from "./reachFeatures";
import { reactionFeatures } from "./reactionFeatures";
import { relayFeatures } from "./relayFeatures";
import { releaseFeatures } from "./releaseFeatures";
import { rideFeatures } from "./rideFeatures";
import { rifleFeatures } from "./rifleFeatures";
import { ringFeatures } from "./ringFeatures";
import { sceneFeatures } from "./sceneFeatures";
import { selectiveSetDownFeatures } from "./selectiveSetDownFeatures";
import { socialFeatures } from "./socialFeatures";
import { sportFeatures } from "./sportFeatures";
import { sportFieldFeatures } from "./sportFieldFeatures";
import { sportStrikeFeatures } from "./sportStrikeFeatures";
import { stageFightFeatures } from "./stageFightFeatures";
import { stretchFeatures } from "./stretchFeatures";
import { strikeFeatures } from "./strikeFeatures";
import { surfaceFeatures } from "./surfaceFeatures";
import { throwFeatures } from "./throwFeatures";
import { toolFeatures } from "./toolFeatures";
import { touchFeatures } from "./touchFeatures";
import { utensilFeatures } from "./utensilFeatures";
import { violinFeatures } from "./violinFeatures";
import { weaponFeatures } from "./weaponFeatures";
import { writingFeatures } from "./writingFeatures";

test("absent chest-pass staging fails before any attempt to play the catch", () => {
  const unstaged = [...catchFeatures({}), ...throwFeatures({})];
  const compiler = new AutoMovieCompiler();
  try {
    for (const name of ["catch-one-hand", "catch-two-palms", "throw-catch-paired"]) {
      const feature = unstaged.find((row) => row.name === name);
      assert.ok(feature, name);
      const capture = checkMotionFeatureCase(compiler, feature);
      assert.equal(capture.verdicts?.[0]?.name, "missing authored input");
      assert.equal(capture.verdicts?.[0]?.passed, false);
      assert.match(capture.verdicts![0]!.detail, /palm marks/);
    }
  } finally {
    compiler.close();
  }
});

test("household discovery keeps every action when equipment and lifts are missing", () => {
  const rows = householdFeatures();
  const compiler = new AutoMovieCompiler();
  try {
    for (const [action, item] of [
      ["load-laundry", "cloth"],
      ["wash-dish", "sponge"],
      ["chop-on-board", "knife"],
      ["use-inhaler", "inhaler"],
      ["take-medicine", "cup"],
    ] as const) {
      const row = rows.find((feature) => feature.name === `household-${action}`);
      assert.ok(row, action);
      const verdict = checkMotionFeatureCase(compiler, row).verdicts?.[0];
      assert.ok(verdict);
      assert.equal(verdict.name, "missing authored input");
      assert.equal(verdict.passed, false);
      assert.ok(verdict.detail.endsWith(`Missing ${item} physical declaration and pickup lift.`));
    }
  } finally {
    compiler.close();
  }
});

test("missing sports equipment does not hide independent actions", () => {
  const rows = [...sportFeatures(), ...sportStrikeFeatures(), ...sportFieldFeatures()];
  assert.ok(rows.some(({ name }) => name === "sport-keeper-dive-left"));
  assert.ok(rows.some(({ name }) => name === "sport-sliding-tackle"));
  assert.ok(rows.find(({ name }) => name === "sport-racket-tennisServe")?.composition);
  const compiler = new AutoMovieCompiler();
  try {
    for (const [name, missing] of [
      ["sport-hammer-turn", /heel/],
      ["sport-high-jump", /bar and mat/],
      ["sport-sprint-start", /leg length/],
    ] as const) {
      const row = rows.find((feature) => feature.name === name);
      assert.ok(row, name);
      const verdict = checkMotionFeatureCase(compiler, row).verdicts?.[0];
      assert.ok(verdict);
      assert.equal(verdict.name, "missing authored input");
      assert.equal(verdict.passed, false);
      assert.match(verdict.detail, missing);
    }
  } finally {
    compiler.close();
  }
});

test("missing bed staging is isolated from the floor crawl", () => {
  const rows = floorFeatures();
  assert.ok(rows.find(({ name }) => name === "floor-crawl")?.composition);
  const bed = rows.find(({ name }) => name === "floor-lie-on-surface");
  assert.ok(bed);
  const compiler = new AutoMovieCompiler();
  try {
    const verdict = checkMotionFeatureCase(compiler, bed).verdicts?.[0];
    assert.ok(verdict);
    assert.equal(verdict.name, "missing authored input");
    assert.equal(verdict.passed, false);
    assert.match(verdict.detail, /measured bed/);
  } finally {
    compiler.close();
  }
});

test("model-dependent cases list before their placements are requested", () => {
  const rows = [...rideFeatures(), ...writingFeatures()];
  const compiler = new AutoMovieCompiler();
  try {
    for (const [name, reason] of [
      ["ride-motorcycle-seated", /motorcycle measurements/],
      ["handling-write-stroke", /table, sheet and pen/],
    ] as const) {
      const row = rows.find((feature) => feature.name === name);
      assert.ok(row, name);
      const verdict = checkMotionFeatureCase(compiler, row).verdicts?.[0];
      assert.ok(verdict);
      assert.equal(verdict.name, "missing authored input");
      assert.equal(verdict.passed, false);
      assert.match(verdict.detail, reason);
    }
  } finally {
    compiler.close();
  }
});

test("headwear and hand presentation report their own missing inputs", () => {
  const rows = [...dressFeatures(), ...helmetFeatures()];
  const compiler = new AutoMovieCompiler();
  try {
    for (const [name, missing] of [
      ["dress-hat", /hat body/],
      ["dress-glasses", /glasses body/],
      ["dress-tip-hat", /hat body/],
      ["dress-present-hand", /left palm/],
      ["helmet-put-on", /shell thickness/],
    ] as const) {
      const row = rows.find((feature) => feature.name === name);
      assert.ok(row, name);
      const verdict = checkMotionFeatureCase(compiler, row).verdicts?.[0];
      assert.ok(verdict);
      assert.equal(verdict.passed, false);
      assert.equal(verdict.name, "missing authored input");
      assert.match(verdict.detail, missing);
    }
  } finally {
    compiler.close();
  }
});

test("strike, surface and social feature cases build admitted authored programs without missing inputs", () => {
  const families = [surfaceFeatures(), socialFeatures(), strikeFeatures()];
  for (const family of families) assert.ok(family.length > 0);
  const rows = families.flat();
  assert.equal(new Set(rows.map(({ name }) => name)).size, rows.length);
  const compiler = new AutoMovieCompiler();
  try {
    for (const feature of rows) {
      const composition = feature.composition;
      assert.ok(composition, feature.name);
      const tracks = Array.isArray(composition) ? composition : [composition];
      assert.ok(tracks.length > 0, feature.name);
      const actions = tracks.flatMap((track) => track.actions);
      assert.ok(actions.length > 0, feature.name);
      for (const action of actions) {
        assert.equal(action.program.type, "program", `${feature.name}:${action.id}`);
        const admitted = compiler.motion.author.program(action.program);
        assert.equal(admitted.success, true, `${feature.name}:${action.id}: ${admitted.success ? "" : JSON.stringify(admitted.errors)}`);
      }
    }
  } finally {
    compiler.close();
  }
});

test("stabilized interaction, weapon, reach, touch, music, face and martial feature cases build admitted programs and models", () => {
  const rows = [
    ...affordanceFeatures(),
    ...handlingFeatures(),
    ...toolFeatures(),
    ...fastenFeatures(),
    ...archeryFeatures(),
    ...crossbowFeatures(),
    ...firearmFeatures(),
    ...rifleFeatures(),
    ...reachFeatures(),
    ...reachArmFeatures(),
    ...touchFeatures(),
    ...musicFeatures(),
    ...faceRestFeatures(),
    ...weaponFeatures(),
    ...bladeFeatures(),
    ...exchangeFeatures(),
    ...martialArtFeatures(),
    ...dartFeatures(),
    ...playFeatures(),
    ...releaseFeatures(),
    ...groupFeatures(),
    ...reactionFeatures(),
    ...stageFightFeatures(),
    ...pourFeatures(),
    ...custodyFeatures(),
    ...crouchFeatures(),
    ...mannerFeatures(),
    ...matFeatures(),
    ...gestureFeatures(),
    ...carrierFeatures(),
    ...benchFeatures(),
    ...propCueFeatures(),
    ...sceneFeatures(),
    ...bringFeatures(),
    ...carrierTakeFeatures(),
    ...gazeFeatures(),
    ...stretchFeatures(),
    ...grapplingFeatures(),
    ...jumpFeatures(),
    ...fingerFeatures(),
    ...ringFeatures(),
    ...medalFeatures(),
    ...armWrestleFeatures(),
    ...dogPartnerFeatures(),
    ...selectiveSetDownFeatures(),
    ...percussionFeatures(),
    ...violinFeatures(),
    ...apparatusFeatures(),
    ...barFeatures(),
    ...carryingFeatures(),
    ...climbFeatures(),
    ...golfFeatures(),
    ...jacketFeatures(),
    ...jugglingFeatures(),
    ...leadFeatures(),
    ...relayFeatures(),
    ...utensilFeatures(),
  ];
  assert.ok(rows.length > 100);
  const compiler = new AutoMovieCompiler();
  try {
    const failures: string[] = [];
    const checkedModels = new Set<string>();
    for (const feature of rows) {
      const models = [
        ...(feature.props ?? []).flatMap((prop) => prop.subject?.type === "model" ? [{ id: prop.id, model: prop.subject }] : []),
        ...(feature.placement ? [{ id: feature.placement.model.id, model: feature.placement.model }] : []),
      ];
      for (const { id, model: subject } of models) {
        const key = `${feature.name}:${id}:${subject.id}`;
        if (!checkedModels.has(key)) {
          checkedModels.add(key);
          const model = compiler.model.prepare(subject, { tables: [], sites: [] });
          if (!model.success)
            failures.push(`${feature.name}:${id}: ${model.errors.map((e) => `${e.path}:${e.reason}`).join("; ")}`);
        }
      }
      const composition = feature.composition;
      assert.ok(composition, feature.name);
      const tracks = Array.isArray(composition) ? composition : [composition];
      assert.ok(tracks.length > 0, feature.name);
      const actions = tracks.flatMap((track) => track.actions);
      assert.ok(actions.length > 0, feature.name);
      for (const action of actions) {
        assert.equal(action.program.type, "program", `${feature.name}:${action.id}`);
        const admitted = compiler.motion.author.program(action.program);
        if (!admitted.success)
          failures.push(`${feature.name}:${action.id}: ${admitted.errors.map((e) => `${e.path}:${e.reason}`).join("; ")}`);
      }
    }
    assert.deepEqual(failures, []);
  } finally {
    compiler.close();
  }
});
