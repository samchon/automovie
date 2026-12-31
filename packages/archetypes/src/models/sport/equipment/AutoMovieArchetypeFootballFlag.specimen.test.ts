import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeFootballFlag } from "./AutoMovieArchetypeFootballFlag";

test("Five cloth strips give the flag four independently limited folds", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeFootballFlag.part({
      length: 0.5, width: 0.05, thickness: 0.002, fold: 35, lengths: 5,
      massKg: 0.03,
      colors: { flag: "#125368" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.03, "whole mass");
    const painted = Object.entries(product.looks!).filter(([id]) => id.includes("strip/cloth"));
    assert.ok(painted.length > 0);
    for (const [id, look] of painted) assert.equal(look.color, "#125368", id);
    readPart(part, (reader) => {
      reader.stands("grip", [0, -0.25, 0]);
      reader.stands("tip", [0, -0.5, 0]);
    });
    const grip = product.sites!.find(({ id }) => id === "grip");
    assert.ok(grip?.surface?.type === "line");
    assert.equal(grip.surface.points.length, 2);
    assertNear(grip.surface.points[1]!.x - grip.surface.points[0]!.x, 0.1, "grip length");
    assertNear(grip.surface.radius, 0.001, "grip radius");
    readPartPieces(part, (piece) => {
      assertNear(piece("cloth").x.size, 0.05, "cloth x size");
      assertNear(piece("cloth").z.size, 0.002, "cloth z size");
    });
    assert.deepEqual(Object.keys(product.controls!).sort(), ["fold1", "fold2", "fold3", "fold4"]);
    readPart(part, (reader) => {
      reader.port("tip", { fold1: 35, fold4: -35 });
      reader.refuses({ fold1: 36 }, { fold4: -36 });
    });
    for (const lengths of [1, 2]) {
      const short = AutoMovieArchetypeFootballFlag.part({ length: 0.5, lengths, massKg: 0.03 });
      const result = readPartProducts(compiler, short);
      assert.deepEqual(result.errors, []);
      assert.deepEqual(Object.keys(result.controls!), lengths === 1 ? [] : ["fold1"]);
      assertNear(result.weight!.mass, 0.03, "whole flag");
      readPart(short, (reader) => {
        reader.stands("grip", [0, -0.25, 0]);
        reader.stands("tip", [0, -0.5, 0]);
        if (lengths === 2)
          for (const fold1 of [60, -60]) {
            const state = { fold1 };
            assertTriple(reader.port("grip", state).at, [0, -0.25, 0], "centre fold");
            const reach = Math.sqrt(3) / 8;
            assertTriple(reader.port("tip", state).at,
              [0, -0.375, fold1 > 0 ? -reach : reach], "free end around the fold");
          }
      });
    }
    for (const lengths of [0, 2.5]) {
      const broken = AutoMovieArchetypeFootballFlag.part({ lengths });
      const result = compiler.model.compile(AutoMovieArchetypePart.model("invalid", AutoMovieArchetypePart.use(broken)));
      assert.ok(!result.success);
      assert.ok(result.errors.some(({ kind, segments, value }) =>
        kind === "range" && segments.at(-1) === "lengths" && value === lengths,
      ), JSON.stringify(result.errors));
    }
  } finally {
    compiler.close();
  }
});
