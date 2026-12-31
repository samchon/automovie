import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStartingGate } from "./AutoMovieArchetypeStartingGate";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("StartingGate declares beams, posts, padded partitions, paired front leaves and rear doors", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStartingGate.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 3500) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["door0", "door1", "door10", "door11", "door12", "door13", "door14", "door15", "door16", "door17", "door18", "door19", "door2", "door20", "door21", "door22", "door23", "door24", "door25", "door26", "door27", "door3", "door4", "door5", "door6", "door7", "door8", "door9", "rear0", "rear1", "rear10", "rear11", "rear12", "rear13", "rear2", "rear3", "rear4", "rear5", "rear6", "rear7", "rear8", "rear9", "stall0", "stall1", "stall10", "stall11", "stall12", "stall13", "stall2", "stall3", "stall4", "stall5", "stall6", "stall7", "stall8", "stall9"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["door0", "door1", "door10", "door11", "door12", "door13", "door14", "door15", "door16", "door17", "door18", "door19", "door2", "door20", "door21", "door22", "door23", "door24", "door25", "door26", "door27", "door3", "door4", "door5", "door6", "door7", "door8", "door9", "rear0", "rear1", "rear10", "rear11", "rear12", "rear13", "rear2", "rear3", "rear4", "rear5", "rear6", "rear7", "rear8", "rear9"]);
  const solidNames = Object.keys(product.solids ?? {});
  assert.ok(solidNames.some((name) => name.includes("frontPost0")));
  assert.ok(solidNames.some((name) => name.includes("rearPost14")));
  assert.ok(solidNames.some((name) => name.includes("frontBeam")));
  assert.ok(solidNames.some((name) => name.includes("rearBeam")));
});

test("StartingGate couples front leaves to door0 across custom stall counts and rejects zero stalls", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStartingGate.part({ stalls: 2, massKg: 500 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 500) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["door0", "door1", "door2", "door3", "rear0", "rear1", "stall0", "stall1"]);
  assert.equal((product.couplings ?? []).length, 3);

  const empty = readPartProducts(compiler, AutoMovieArchetypeStartingGate.part({ stalls: 0 }));
  assert.ok(empty.errors.length > 0);
});
