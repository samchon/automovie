import { WET_FLOOR_FRICTION } from "../../../internal/floor-hazard-patch/WET_FLOOR_FRICTION";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeFloorHazardPatch } from "./AutoMovieArchetypeFloorHazardPatch";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const REFERENCE = AutoMovieArchetypeFloorHazardPatch.REFERENCE;

const idsOf = (declaration: IAutoMovieModelDeclaration): readonly string[] =>
  requireArchetypeFixture(
    compiler.model.compile(declaration),
  ).model.affordances.map(({ id }) => id);

describe("AutoMovieArchetypeFloorHazardPatch", (): void => {
  test("gives water its outline and a sign its carrying bar", (): void => {
    const water = idsOf(
      AutoMovieArchetypeFloorHazardPatch.create({
        kind: "puddle",
        ...REFERENCE.puddle,
      }),
    );
    const sign = idsOf(
      AutoMovieArchetypeFloorHazardPatch.create({
        kind: "wetFloorSign",
        ...REFERENCE.wetFloorSign,
      }),
    );
    assert.deepEqual([...water].sort(), ["center", "perimeter"]);
    assert.deepEqual([...sign].sort(), ["backFold", "frontFold", "signGrip"]);
  });

  test("publishes the stated friction and reports an unstated one", (): void => {
    for (const kind of ["puddle", "wetFloorPatch"] as const) {
      const friction = {
        against: "leather",
        static: 0.3,
        kinetic: 0.2,
        source: "Authored for this test.",
      } as const;
      const model = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeFloorHazardPatch.create({
            kind,
            ...REFERENCE[kind],
            friction: [...REFERENCE[kind].friction, friction],
          }),
        ),
      );
      for (const part of publishedParts({ compiler, publication: model }, "water")) {
        const read = (against: "rubber" | "leather" | "wood" | "felt") =>
          compiler.model.product(model, { type: "friction", part, against });
        const rubber = requireArchetypeFixture(read("rubber"));
        assert.equal(rubber.static, WET_FLOOR_FRICTION[0]!.static);
        assert.equal(rubber.kinetic, WET_FLOOR_FRICTION[0]!.kinetic);
        const leather = requireArchetypeFixture(read("leather"));
        assert.equal(leather.static, friction.static);
        assert.equal(leather.kinetic, friction.kinetic);
        const wood = read("wood");
        assert.ok(
          wood.success && wood.warnings?.some(({ kind }) => kind === "missing"),
          JSON.stringify(wood),
        );
        assert.ok(!read("felt").success);
      }
    }
  });

  test("names the measurement that is not positive", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeFloorHazardPatch.create({
        kind: "puddle",
        ...REFERENCE.puddle,
        thickness: 0,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(
      faults.some(({ segments }) => segments.includes("thickness")),
    );
  });

  test("applies the stated water look to the water part", (): void => {
    const look = { color: "#123456", opacity: 0.4, roughness: 0.2 } as const;
    for (const kind of ["puddle", "wetFloorPatch"] as const) {
      const declaration = AutoMovieArchetypeFloorHazardPatch.create({
        kind,
        ...REFERENCE[kind],
        look,
      });
      requireArchetypeFixture(compiler.model.compile(declaration));
      const water = declaration.parts.find(({ id }) => id === "water");
      assert.ok(water);
      assert.equal(water.color, look.color);
      assert.equal(water.opacity, look.opacity);
      assert.equal(water.roughness, look.roughness);
    }
  });
});
