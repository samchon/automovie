import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeUmbrella } from "./AutoMovieArchetypeUmbrella";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test.each([
  ["classic", false, 0.66, 0.84],
  ["classic", true, 0.66, 0.84],
  ["exec", true, 0.91, 0.955],
] as const)("stands the %s umbrella with open=%s at its length and mass", (model, open, kg, length) => {
  const product = readPartProducts(compiler, AutoMovieArchetypeUmbrella.part({ model, open }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null && product.weight !== null);
  assertNear(product.weight.mass, kg, "mass");
  assertNear(product.bounds.size.y, length, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), open ? ["canopy", "grip"] : ["grip"]);
  assert.ok(product.controls !== null);
  const runner = product.controls.runner;
  assert.ok(typeof runner === "number");
  assert.ok(Object.keys(product.controls).filter((name) => /^rib\d+$/.test(name)).length === 8);
});

test("umbrella grip lies on the handle and the runner follows the build", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeUmbrella.part({ open: true, build: { ribs: 5 } }));
  assert.deepEqual(product.errors, []);
  const grip = product.sites!.find(({ id }) => id === "grip")!;
  assertTriple([grip.frame.translation.x, grip.frame.translation.y, grip.frame.translation.z], [0, 0.06, 0], "grip");
  const canopy = product.sites!.find(({ id }) => id === "canopy")!;
  assertNear(canopy.frame.translation.y, 0.81, "canopy height");
  assert.ok(product.controls !== null);
  assert.equal(Object.keys(product.controls).filter((name) => /^rib\d+$/.test(name)).length, 5);
  const faulty = readPartProducts(compiler, AutoMovieArchetypeUmbrella.part({ build: { ribs: 2 } }));
  assert.ok(faulty.errors.length > 0, "too few ribs report a finding");
});

test("umbrella emits stretchers hinged on the moving runner and open canopy gores and checks positive dimensions", () => {
  const open = AutoMovieArchetypeUmbrella.part({ open: true, build: { ribs: 6 } });
  assert.equal(Object.keys(open.uses).filter((name) => /^stretcher\d+$/.test(name)).length, 6);
  assert.equal(Object.keys(open.uses).filter((name) => /^canopy\d+$/.test(name)).length, 6);
  const stretcherJoin = open.joins.stretcher0;
  assert.ok(stretcherJoin && stretcherJoin.type === "hinge");
  assert.deepEqual(stretcherJoin.from, { use: "runner", name: "stretcherMount0" });
  assert.equal(stretcherJoin.drive, "follower");
  const stretcherCouplings = (open.rig?.couplings ?? []).filter((entry) => /^stretcher\d+Follows$/.test(entry.id));
  assert.equal(stretcherCouplings.length, 6);
  assert.ok(stretcherCouplings.every((entry) => entry.type === "sum" && entry.terms.some((term) => term.coordinate.of === "runner")));
  const closed = AutoMovieArchetypeUmbrella.part({ open: false, build: { ribs: 6 } });
  assert.equal(Object.keys(closed.uses).filter((name) => /^canopy\d+$/.test(name)).length, 0);
  const closedJoin = closed.joins.stretcher0;
  assert.ok(closedJoin && closedJoin.type === "hinge" && Array.isArray(closedJoin.range) && closedJoin.range[0] === 0);
  const invalid = readPartProducts(compiler, AutoMovieArchetypeUmbrella.part({ length: -0.5 }));
  assert.ok(invalid.errors.length > 0, "negative length reports a finding");
});
