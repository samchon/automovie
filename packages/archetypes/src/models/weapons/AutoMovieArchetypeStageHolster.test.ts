import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { COSTUME_INPUTS } from "../../executable/cases/internal/COSTUME_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageHolster } from "./AutoMovieArchetypeStageHolster";

const INCH: number = 0.0254;
const location: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeStageHolster.test.ts",
  line: 14,
  column: 18,
};

test("holds the pistol's butt at the chosen ride above the belt, the mouth below it by what stands out", (): void => {
  for (const [model, ride] of [
    ["midRide", 0],
    ["lowRide", -1.5 * INCH],
    ["highRide", 1.5 * INCH],
  ] satisfies ["midRide" | "lowRide" | "highRide", number][]) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStageHolster.create(
          { location, model, ...COSTUME_INPUTS.holster },
          1,
        ),
      ),
    );
    const { model: compiled } = publication;
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, {
        tables: ["extent"],
        sites: compiled.affordances.map(({ id }) => id),
      }),
    );
    const { depth, exposed } = compiled.dimensions;
    assert.ok(depth !== undefined && exposed !== undefined);
    const mouth: number = ride - exposed;
    const socket = compiled.affordances.find(({ id }) => id === "socket")!
      .frame.translation;
    const belt = compiled.affordances.find(({ id }) => id === "belt")!
      .frame.translation;
    const pouch = archetypeExtent(reader, "y", ["pouch"]);
    const across = archetypeExtent(reader, "x", ["pouch"]);
    const loop = archetypeExtent(reader, "x", ["loop"]);
    assert.ok(Math.abs(socket.y - mouth) <= 1e-15, `${model}: socket height`);
    assert.ok(socket.x >= across.low && socket.x <= across.high, `${model}: socket over the pouch`);
    assert.ok(Math.abs(across.low - loop.high) <= 1e-12, `${model}: pouch meets loop`);
    assert.ok(Math.abs(pouch.high - mouth) <= 1e-15, `${model}: pouch mouth`);
    assert.ok(Math.abs(pouch.size - depth) <= 1e-12, `${model}: pouch depth`);
    assert.deepEqual(belt, { x: 0, y: 0, z: 0 });
    assert.deepEqual(inspectArchetypeModel(compiler, publication), []);
  }
});

test("reports missing authored holster pouch, loop or mass dimensions", (): void => {
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeStageHolster.create({ location, model: "midRide" }),
    ).success,
  );
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeStageHolster.create({
        location,
        model: "midRide",
        ...COSTUME_INPUTS.holster,
        depth: 0,
      }),
    ).success,
  );
});
