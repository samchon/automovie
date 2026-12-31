import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeWoodStock } from "./AutoMovieArchetypeWoodStock";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("wood stock declares board and sawhorse with reference masses, bounds and sites", () => {
  const board = readPartProducts(compiler, AutoMovieArchetypeWoodStock.part());
  assert.deepEqual(board.errors, []);
  assert.ok(board.weight !== null && board.bounds !== null);
  assertNear(board.weight.mass, 1.7, "board mass");
  assertNear(board.bounds.size.x, 1.2, "board length");
  assertNear(board.bounds.size.y, 0.02, "board thickness");
  assertNear(board.bounds.size.z, 0.14, "board width");
  assert.deepEqual([...(board.sites ?? [])].map(({ id }) => id).sort(), ["edge", "farEnd", "measureEnd", "top"]);

  const horse = readPartProducts(compiler, AutoMovieArchetypeWoodStock.part({ kind: "sawhorse" }));
  assert.deepEqual(horse.errors, []);
  assert.ok(horse.weight !== null && horse.bounds !== null);
  assertNear(horse.weight.mass, 5, "sawhorse mass");
  assertNear(horse.bounds.size.x, 0.8, "sawhorse length");
  assertNear(horse.bounds.size.y, 0.62, "sawhorse height");
  assert.deepEqual([...(horse.sites ?? [])].map(({ id }) => id).sort(), ["beamGrip", "top"]);
});

test("wood stock board partitions board and offcut across a loose cut hinge and switches grip by hold", () => {
  const marked = readPartProducts(compiler, AutoMovieArchetypeWoodStock.part({ length: 1, cut: 0.35, hold: 0.55 }));
  assert.deepEqual(marked.errors, []);
  assert.ok(marked.weight !== null && marked.sites !== null && marked.joints !== null);
  const markedGrip = marked.sites.find(({ id }) => id === "grip")!;
  const cutLine = marked.sites.find(({ id }) => id === "cutLine")!;
  const measureEnd = marked.sites.find(({ id }) => id === "measureEnd")!;
  const top = marked.sites.find(({ id }) => id === "top")!;
  assertNear(markedGrip.frame.translation.x, -0.05, "hold on kept board");
  assertNear(cutLine.frame.translation.x, 0.15, "cut line position");
  assertNear(measureEnd.frame.translation.x, 0.5, "measure end position");
  assertNear(top.frame.translation.x, -0.175, "kept top center");
  assert.ok(marked.joints.some(({ id }) => id === "cut"), "cut hinge exists");
  assert.ok((marked.rig?.loose ?? []).some((entry) => entry.id === "wood"), "cut hinge is listed loose");

  const short = readPartProducts(compiler, AutoMovieArchetypeWoodStock.part({ length: 1, cut: 0.35, hold: 0.1 }));
  assert.deepEqual(short.errors, []);
  const shortGrip = short.sites!.find(({ id }) => id === "grip")!;
  assertNear(shortGrip.frame.translation.x, 0.4, "hold on offcut");
});

test("wood stock sawhorse places rungs along leaning legs from the floor", () => {
  const horse = (rungDiameter: number) =>
    readPartProducts(
      compiler,
      AutoMovieArchetypeWoodStock.part({
        kind: "sawhorse",
        height: 0.63,
        beamDepth: 0.06,
        spread: 0.9,
        rungRise: 0.25,
        rungDiameter,
      }),
    );
  const thin = horse(0.02);
  const thick = horse(0.04);
  assert.deepEqual(thin.errors, []);
  assert.deepEqual(thick.errors, []);
  assert.ok(thin.weight !== null && thick.weight !== null);
  const added = thick.weight.mass - thin.weight.mass;
  const expected = 2 * 800 * 0.6 * Math.PI * (0.02 * 0.02 - 0.01 * 0.01);
  assert.ok(Math.abs(added - expected) < 1e-3, `added rung mass ${added} vs ${expected}`);
});

test("wood stock reports faulty board dimensions and out-of-range cut", () => {
  const faultyLength = readPartProducts(compiler, AutoMovieArchetypeWoodStock.part({ kind: "board", length: -1 }));
  assert.ok(faultyLength.errors.length > 0, "negative length reports a finding");
  const faultyCut = readPartProducts(compiler, AutoMovieArchetypeWoodStock.part({ kind: "board", length: 1, cut: 1.5 }));
  assert.ok(faultyCut.errors.length > 0, "cut past board length reports a finding");
});
