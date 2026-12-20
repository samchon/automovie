import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { catchFeatures } from "./catchFeatures";
import { checkMotionFeatureCase } from "./checkMotionFeatureCase";
import { dressFeatures } from "./dressFeatures";
import { helmetFeatures } from "./helmetFeatures";
import { floorFeatures } from "./floorFeatures";
import { householdFeatures } from "./householdFeatures";
import { rideFeatures } from "./rideFeatures";
import { socialFeatures } from "./socialFeatures";
import { strikeFeatures } from "./strikeFeatures";
import { surfaceFeatures } from "./surfaceFeatures";
import { writingFeatures } from "./writingFeatures";
import { sportFeatures } from "./sportFeatures";
import { sportFieldFeatures } from "./sportFieldFeatures";
import { sportStrikeFeatures } from "./sportStrikeFeatures";
import { throwFeatures } from "./throwFeatures";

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

test("missing sports equipment and swing marks do not hide independent actions", () => {
  const rows = [...sportFeatures(), ...sportStrikeFeatures(), ...sportFieldFeatures()];
  assert.ok(rows.some(({ name }) => name === "sport-keeper-dive-left"));
  assert.ok(rows.some(({ name }) => name === "sport-sliding-tackle"));
  const compiler = new AutoMovieCompiler();
  try {
    for (const [name, missing] of [
      ["sport-header", /football/],
      ["sport-forehand", /face speed/],
      ["sport-kick-ball", /football/],
      ["sport-racket-tennisServe", /swing marks/],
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
  const rows = [...surfaceFeatures(), ...socialFeatures(), ...strikeFeatures()];
  assert.equal(rows.length, 65);
  const compiler = new AutoMovieCompiler();
  try {
    for (const feature of rows) {
      const composition = feature.composition;
      const tracks = Array.isArray(composition) ? composition : [composition];
      assert.ok(tracks.length > 0, feature.name);
      const actions = tracks.flatMap((track) => track.actions);
      assert.ok(actions.length > 0, feature.name);
      for (const action of actions) {
        assert.equal(action.program.type, "program", `${feature.name}:${action.id}`);
        const admitted = compiler.motion.program(action.program);
        assert.equal(admitted.success, true, `${feature.name}:${action.id}: ${admitted.success ? "" : JSON.stringify(admitted.errors)}`);
      }
    }
  } finally {
    compiler.close();
  }
});
