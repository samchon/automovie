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

test("holds the pistol's socket at the chosen ride above the belt, the pouch hanging its depth below", (): void => {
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
        sites: compiled.model.affordances.map(({ id }) => id),
      }),
    );
    const depth: number | undefined = compiled.dimensions.depth;
    assert.ok(depth !== undefined);
    const socket = compiled.model.affordances.find(({ id }) => id === "socket")!
      .frame.translation;
    const belt = compiled.model.affordances.find(({ id }) => id === "belt")!
      .frame.translation;
    const pouch = archetypeExtent(reader, "y", ["pouch"]);
    const across = archetypeExtent(reader, "x", ["pouch"]);
    const loop = archetypeExtent(reader, "x", ["loop"]);
    assert.ok(Math.abs(socket.y - ride) <= 1e-15, `${model}: socket height`);
    assert.ok(socket.x >= across.low && socket.x <= across.high, `${model}: socket over the pouch`);
    assert.ok(Math.abs(across.low - loop.high) <= 1e-12, `${model}: pouch meets loop`);
    assert.ok(Math.abs(pouch.high - ride) <= 1e-15, `${model}: pouch mouth`);
    assert.ok(Math.abs(pouch.size - depth) <= 1e-12, `${model}: pouch depth`);
    assert.deepEqual(belt, { x: 0, y: 0, z: 0 });
    assert.deepEqual(inspectArchetypeModel(compiler, publication), []);
  }
});

test("refuses missing authored holster pouch, loop or mass dimensions", (): void => {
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
