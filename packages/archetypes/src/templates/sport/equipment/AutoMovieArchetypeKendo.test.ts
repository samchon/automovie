import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeKendoDo } from "./AutoMovieArchetypeKendoDo";
import { AutoMovieArchetypeKendoKote } from "./AutoMovieArchetypeKendoKote";
import { AutoMovieArchetypeKendoMen } from "./AutoMovieArchetypeKendoMen";
import { AutoMovieArchetypeKendoTare } from "./AutoMovieArchetypeKendoTare";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("kendo men declares dome shell, counted grille bars, flaps and refuses invalid bar counts", () => {
  const defaultMen = AutoMovieArchetypeKendoMen.part();
  assert.equal(defaultMen.groups?.length, 1);
  assert.equal(defaultMen.groups?.[0]?.count.value, 14);
  assert.equal(defaultMen.groups?.[0]?.count.least, 2);

  const product = readPartProducts(compiler, defaultMen);
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 1.2) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["men", "tsuki", "wear"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["liftLeft", "liftRight", "throat"]);
  const uniqueBars = (solids: Readonly<Record<string, unknown>> | null) =>
    new Set(Object.keys(solids ?? {}).filter((id) => id.includes("grille")).map((id) => id.replace(/\[.*\]$/, "")));
  assert.equal(uniqueBars(product.solids).size, 14);
  assert.ok(Object.keys(product.solids ?? {}).some((id) => id.includes("middleBar")));
  assert.ok(Object.keys(product.solids ?? {}).some((id) => id.includes("shell")));

  const fewer = readPartProducts(compiler, AutoMovieArchetypeKendoMen.part({ bars: 6 }));
  assert.deepEqual(fewer.errors, []);
  assert.equal(uniqueBars(fewer.solids).size, 6);

  const invalid = readPartProducts(compiler, AutoMovieArchetypeKendoMen.part({ bars: 1 }));
  assert.ok(invalid.errors.length > 0, "bars below 2 must report a finding");
  assert.equal(uniqueBars(invalid.solids).size, 0);
  assert.ok(!Object.keys(invalid.solids ?? {}).some((id) => id.includes("middleBar")));
});

test("kendo do exposes struck sides, sweep plate drawing and chestArc in degrees", () => {
  assert.equal(AutoMovieArchetypeKendoDo.UNITS.chestArc, "degrees");
  assert.equal(AutoMovieArchetypeKendoDo.REFERENCE.chestArc, 110);
  const part = AutoMovieArchetypeKendoDo.part({
    pressed: { area: 0.01, rows: [{ force: 50, depth: 0.005 }], greatest: 0.01 },
  });
  const plateUse = part.uses.plate;
  assert.ok(plateUse && typeof plateUse.part === "object" && plateUse.part.type === "leaf");
  assert.equal(plateUse.part.drawing?.type, "sweep");

  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 1.2) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["hidariDo", "migiDo", "wear"]);
});

test("kendo kote mirrors thumb side by hand and exposes wrist articulation", () => {
  const right = readPartProducts(compiler, AutoMovieArchetypeKendoKote.part({ hand: "right" }));
  const left = readPartProducts(compiler, AutoMovieArchetypeKendoKote.part({ hand: "left" }));
  assert.deepEqual(right.errors, []);
  assert.deepEqual(left.errors, []);
  assert.deepEqual([...(right.sites ?? []).map(({ id }) => id)].sort(), ["kote", "wear"]);
  assert.deepEqual(Object.keys(right.controls ?? {}), ["wrist"]);
  assert.ok(right.weight !== null && Math.abs(right.weight.mass - 0.25) < 1e-6);
  assert.ok(Object.keys(right.solids ?? {}).some((id) => id.includes("thumb")));
});

test("kendo tare couples rear flaps to front flaps and exposes wrap and hang controls", () => {
  assert.equal(AutoMovieArchetypeKendoTare.REFERENCE.beltTurn, 25);
  assert.equal(AutoMovieArchetypeKendoTare.REFERENCE.beltBend, 30);
  assert.equal(AutoMovieArchetypeKendoTare.REFERENCE.flapSwing, 90);
  const part = AutoMovieArchetypeKendoTare.part();
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.5) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["wear"]);
  assert.deepEqual(
    Object.keys(product.controls ?? {}).sort(),
    ["hangLeft", "hangMiddle", "hangRight", "wrapLeft", "wrapRight"],
  );
  assert.equal(product.couplings?.length ?? 0, 2);
});
