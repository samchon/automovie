import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDressing } from "./AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarmentDraft } from "./AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentFabric } from "./AutoMovieArchetypeGarmentFabric";
import { AutoMovieArchetypeGarmentPiece } from "./AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeHorse } from "../../templates/animals/AutoMovieArchetypeHorse";

function blanket(ring: string) {
  return AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "horseBlanket",
    density: 0.2,
    parts: [AutoMovieArchetypeGarmentPiece.wrap({
      id: "blanket",
      length: 2.4,
      width: 0.7,
      overlap: 0.15,
      courses: 1,
      ring,
      allowance: 0.002,
      origin: { x: 0, y: 0, z: 0 },
    })],
  });
}

test("a horse blanket dresses a part-model horse through its wearer rings", () => {
  const horse = AutoMovieArchetypeHorse.part({ withersHeight: 1.72, girth: 2.04, massKg: 640 });
  const model = AutoMovieArchetypePart.model("horse", AutoMovieArchetypePart.use(horse));
  const garment = blanket("saddle");
  const dressing = AutoMovieArchetypeDressing.draft(undefined, {
    id: "horseBlanketDressing",
    wearer: model,
    layers: [AutoMovieArchetypeDressing.layer({
      id: "blanket",
      garment,
      color: "#123456",
      at: { x: 0, y: 0, z: 0 },
      clearance: 0.005,
      stretch: 0.2,
      fabric: AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", density: 0.2, thickness: 0.002 }),
    })],
  });
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.parts.replace([model]).success);
    const wearer = compiler.model.product(dressing, { type: "wearer" });
    assert.ok(wearer.success, wearer.success ? "" : JSON.stringify(wearer.errors));
    assert.ok(wearer.value.positions.length > 0);
    const layers = compiler.model.product(dressing, { type: "layers" });
    assert.ok(layers.success, layers.success ? "" : JSON.stringify(layers.errors));
    assert.equal(layers.value.length, 1);
    const cut = layers.value[0]!.cut;
    assert.deepEqual(cut.placements["blanket.0"]!.around, "saddle");
    const fit = compiler.model.product(dressing, { type: "fit" });
    assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
    assert.equal(fit.value.layers.length, 1);
    const draw = new Float32Array(fit.value.layers[0]!.positions.length);
    const report = fit.value.update(wearer.value.positions, [draw], true);
    assert.ok(report.success, JSON.stringify(report));
    assert.ok((report.contacts ?? []).length > 0, "blanket contacts the horse");
    for (const contact of report.contacts ?? []) assert.ok(contact.gap >= 0, "nonnegative clearance");
  } finally {
    compiler.close();
  }
});

test("a horse blanket names a missing wearer ring in a located finding", () => {
  const horse = AutoMovieArchetypeHorse.part({ withersHeight: 1.72, girth: 2.04, massKg: 640 });
  const model = AutoMovieArchetypePart.model("horse", AutoMovieArchetypePart.use(horse));
  const dressing = AutoMovieArchetypeDressing.draft(undefined, {
    id: "horseBlanketMissing",
    wearer: model,
    layers: [AutoMovieArchetypeDressing.layer({
      id: "blanket",
      garment: blanket("missing"),
      at: { x: 0, y: 0, z: 0 },
      clearance: 0.005,
      stretch: 0.2,
      fabric: AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", density: 0.2, thickness: 0.002 }),
    })],
  });
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.parts.replace([model]).success);
    const layers = compiler.model.product(dressing, { type: "layers" });
    assert.equal(layers.success, false);
    assert.ok(layers.errors.some(({ reason }) => reason.includes("missing")), JSON.stringify(layers.errors));
  } finally {
    compiler.close();
  }
});
