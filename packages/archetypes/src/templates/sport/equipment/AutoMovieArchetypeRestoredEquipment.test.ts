import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeGlove } from "./AutoMovieArchetypeGlove";
import { AutoMovieArchetypeHighJump } from "./AutoMovieArchetypeHighJump";
import { AutoMovieArchetypeIceSkate } from "./AutoMovieArchetypeIceSkate";
import { AutoMovieArchetypeLandingMat } from "./AutoMovieArchetypeLandingMat";
import { AutoMovieArchetypeLariat } from "./AutoMovieArchetypeLariat";
import { AutoMovieArchetypePogoStick } from "./AutoMovieArchetypePogoStick";
import { AutoMovieArchetypeRacket } from "./AutoMovieArchetypeRacket";
import { AutoMovieArchetypeTransitionRack } from "./AutoMovieArchetypeTransitionRack";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Glove declares fielder and catcher stalls, counted web straps, fold hinge and hand/pocket sites", () => {
  const fielder = readPartProducts(compiler, AutoMovieArchetypeGlove.part());
  assert.deepEqual(fielder.errors, []);
  assert.ok(fielder.weight !== null && Math.abs(fielder.weight.mass - 0.6) < 1e-6);
  assert.deepEqual([...(fielder.sites ?? []).map(({ id }) => id)].sort(), ["hand", "pocket"]);
  assert.deepEqual(Object.keys(fielder.controls ?? {}).sort(), ["fold"]);

  const catcher = readPartProducts(compiler, AutoMovieArchetypeGlove.part({ kind: "catcher", hand: "right", webStraps: 3 }));
  assert.deepEqual(catcher.errors, []);
  assert.ok(catcher.weight !== null && Math.abs(catcher.weight.mass - 0.8) < 1e-6);

  const badWeb = readPartProducts(compiler, AutoMovieArchetypeGlove.part({ webStraps: -1 }));
  assert.ok(badWeb.errors.length > 0);
});

test("Racket supports strung, blade and core builds across all five sports and exposes MODELS", () => {
  assert.ok(AutoMovieArchetypeRacket.MODELS.tennis.headWidth !== undefined);
  assert.ok(AutoMovieArchetypeRacket.MODELS.tableTennis.headLength !== undefined);
  assert.ok(AutoMovieArchetypeRacket.MODELS.padel.mass !== undefined);

  const tennis = readPartProducts(compiler, AutoMovieArchetypeRacket.part({ kind: "tennis" }));
  assert.deepEqual(tennis.errors, []);
  assert.deepEqual([...(tennis.sites ?? []).map(({ id }) => id)].sort(), ["face", "grip", "sweetSpot", "throat"]);

  const badminton = readPartProducts(compiler, AutoMovieArchetypeRacket.part({ kind: "badminton" }));
  assert.deepEqual(badminton.errors, []);
  assert.deepEqual([...(badminton.sites ?? []).map(({ id }) => id)].sort(), ["face", "grip", "sweetSpot"]);

  const bat = readPartProducts(compiler, AutoMovieArchetypeRacket.part({ kind: "tableTennis" }));
  assert.deepEqual(bat.errors, []);
  assert.deepEqual([...(bat.sites ?? []).map(({ id }) => id)].sort(), ["face", "grip", "sweetSpot"]);

  const padel = readPartProducts(compiler, AutoMovieArchetypeRacket.part({ kind: "padel", holeRings: 2 }));
  assert.deepEqual(padel.errors, []);
  assert.ok(padel.weight !== null && Math.abs(padel.weight.mass - 0.36) < 1e-6);
});

test("Lariat declares loop morph, coupled close/draw slides, coils and cord matter", () => {
  const rigid = readPartProducts(compiler, AutoMovieArchetypeLariat.part());
  assert.deepEqual(rigid.errors, []);
  assert.ok(rigid.weight !== null && Math.abs(rigid.weight.mass - 0.6) < 1e-6);
  const siteIds = [...(rigid.sites ?? []).map(({ id }) => id)].sort();
  assert.deepEqual(siteIds, ["coils", "eye", "hondo", "loop", "spoke", "tail"]);
  assert.ok(Object.keys(rigid.controls ?? {}).includes("close"));
  assert.ok(Object.keys(rigid.controls ?? {}).includes("draw"));
  assert.ok(Object.keys(rigid.controls ?? {}).includes("closing"));

  const badTurns = readPartProducts(compiler, AutoMovieArchetypeLariat.part({ turns: 0 }));
  assert.ok(badTurns.errors.length > 0);
});

test("IceSkate declares rockered runner, edges, holders, boot, quarter, toeCap and ankle hinge", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeIceSkate.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.7) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["blade", "boot", "leftEdge", "rightEdge"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["ankle"]);
});

test("PogoStick declares hollow barrel, pedals, grips and sliding plunger with moving foot site", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypePogoStick.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 3.5) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["foot", "leftGrip", "leftPedal", "rightGrip", "rightPedal"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["tip"]);
});

test("LandingMat, TransitionRack and HighJump crossbar compile cleanly with restored finishes", () => {
  const mat = readPartProducts(compiler, AutoMovieArchetypeLandingMat.part({ kind: "poleVault", frontPads: true }));
  assert.deepEqual(mat.errors, []);
  assert.deepEqual([...(mat.sites ?? []).map(({ id }) => id)].sort(), ["top"]);

  const rack = readPartProducts(compiler, AutoMovieArchetypeTransitionRack.part());
  assert.deepEqual(rack.errors, []);
  assert.ok(rack.weight !== null && Math.abs(rack.weight.mass - 15) < 1e-6);
  assert.deepEqual([...(rack.sites ?? []).map(({ id }) => id)].sort(), ["bar"]);

  const bar = readPartProducts(compiler, AutoMovieArchetypeHighJump.crossbarPart());
  assert.deepEqual(bar.errors, []);
  assert.deepEqual([...(bar.sites ?? []).map(({ id }) => id)].sort(), ["bar"]);
  const barSolids = Object.keys(bar.solids ?? {});
  assert.ok(barSolids.some((name) => name.includes("leftEnd")));
  assert.ok(barSolids.some((name) => name.includes("rightEnd")));

  const highJump = readPartProducts(compiler, AutoMovieArchetypeHighJump.part({ kind: "highJump" }));
  assert.deepEqual(highJump.errors, []);
  const hjSolids = Object.keys(highJump.solids ?? {});
  assert.ok(hjSolids.some((name) => name.includes("leftSupport")));
  assert.ok(hjSolids.some((name) => name.includes("rightSupport")));

  const pvPart = AutoMovieArchetypeHighJump.part({ kind: "poleVault" });
  const poleVault = readPartProducts(compiler, pvPart);
  assert.deepEqual(poleVault.errors, []);
  assert.deepEqual([...(poleVault.sites ?? []).map(({ id }) => id)].sort(), ["bar", "box"]);
  const pvSolids = Object.keys(poleVault.solids ?? {});
  for (const piece of ["leftArm", "rightArm", "leftPeg", "rightPeg", "leftBacking", "rightBacking", "boxFloor", "boxStop", "leftBoxSide", "rightBoxSide"]) {
    assert.ok(pvSolids.some((name) => name.includes(piece)), `missing ${piece}`);
  }
  assert.equal(pvPart.uses.drawn?.draw?.family, "vaultBox");
  assert.ok(pvPart.uses.drawn?.draw?.laws?.boxRun !== undefined);
  assert.deepEqual((pvPart.fragments ?? []).map(({ id }) => id), ["barOff"]);

  const breakableHj = AutoMovieArchetypeHighJump.part({ kind: "highJump", dislodge: 2 });
  assert.deepEqual((breakableHj.fragments ?? []).map(({ id }) => id), ["barOff"]);
  assert.deepEqual(breakableHj.flight, { outcome: { fracture: 2 } });
});
