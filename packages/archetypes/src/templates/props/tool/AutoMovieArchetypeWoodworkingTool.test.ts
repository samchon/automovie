import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeWoodworkingTool } from "./AutoMovieArchetypeWoodworkingTool";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("woodworking tools declare each kind with its reference mass and contacts", () => {
  const sanding = readPartProducts(compiler, AutoMovieArchetypeWoodworkingTool.part({ kind: "sandingBlock" }));
  assert.deepEqual(sanding.errors, []);
  assert.ok(sanding.weight !== null && Math.abs(sanding.weight.mass - 0.16) < 1e-9);
  assert.deepEqual([...(sanding.sites ?? [])].map(({ id }) => id).sort(), ["grip", "gritFace"]);
  const tape = readPartProducts(compiler, AutoMovieArchetypeWoodworkingTool.part({ kind: "measuringTape" }));
  assert.deepEqual(tape.errors, []);
  assert.ok(tape.weight !== null && Math.abs(tape.weight.mass - 0.25) < 1e-9 && tape.controls !== null);
  assert.ok(typeof tape.controls.bladeExtension === "number" && typeof tape.controls.bladeLock === "number");
  assert.deepEqual([...(tape.sites ?? [])].map(({ id }) => id).sort(), ["bladeLockPush", "caseGrip", "hookTip"]);
  const chisel = readPartProducts(compiler, AutoMovieArchetypeWoodworkingTool.part({ kind: "chisel" }));
  assert.deepEqual(chisel.errors, []);
  assert.ok(chisel.weight !== null && Math.abs(chisel.weight.mass - 0.28) < 1e-9);
  assert.deepEqual([...(chisel.sites ?? [])].map(({ id }) => id).sort(), ["bladeEdge", "grip", "strikeButt"]);
});

test("woodworking tools report faulty dimensions", () => {
  const faulty = readPartProducts(compiler, AutoMovieArchetypeWoodworkingTool.part({ kind: "sandingBlock", blockLength: -0.1 }));
  assert.ok(faulty.errors.length > 0, "negative block length reports a finding");
});

test("measuring tape emits counted sliding leaves and chisel includes ferrule and neck", () => {
  const tape = AutoMovieArchetypeWoodworkingTool.part({ kind: "measuringTape", leaves: 4 });
  assert.ok(tape.controls && "joint" in tape.controls.bladeExtension! && "joint" in tape.controls.bladeLock!);
  assert.equal(Object.keys(tape.uses).filter((name) => /^leaf\d+$/.test(name)).length, 4);
  assert.equal(tape.joins.bladeExtension?.type, "slide");
  const leaf1 = tape.joins.leaf1;
  assert.ok(leaf1 && leaf1.type === "slide");
  assert.equal(leaf1.drive, "follower");
  assert.equal((tape.rig?.couplings ?? []).filter((entry) => /^leaf\d+Follows$/.test(entry.id)).length, 3);
  assert.equal(tape.joins.bladeLock?.type, "slide");
  const invalidLeaves = AutoMovieArchetypeWoodworkingTool.part({ kind: "measuringTape", leaves: 0 });
  assert.equal(Object.keys(invalidLeaves.uses).filter((name) => /^leaf\d+$/.test(name)).length, 0);
  const compiledInvalid = readPartProducts(compiler, invalidLeaves);
  assert.ok(compiledInvalid.errors.length > 0, "zero leaves reports a finding");
  const chisel = AutoMovieArchetypeWoodworkingTool.part({ kind: "chisel" });
  assert.ok("ferrule" in chisel.uses && "neck" in chisel.uses);
});
