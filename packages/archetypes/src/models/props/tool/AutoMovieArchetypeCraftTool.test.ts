import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeCraftTool } from "./AutoMovieArchetypeCraftTool";

const location = {
  file: "src/models/props/tool/AutoMovieArchetypeCraftTool.test.ts",
  line: 9,
  column: 18,
} as const;

function build(params: Omit<AutoMovieArchetypeCraftTool.IParams, "location">) {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeCraftTool.create({ location, ...params }),
    ),
  );
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { model, reader };
}

describe("AutoMovieArchetypeCraftTool", (): void => {
  test("draws each tool as a rod along +Z whose diameter and weight are its stated radius and mass", (): void => {
    for (const kind of AutoMovieArchetypeCraftTool.KINDS) {
      const { model: tool, reader } = build({ kind });
      const radius: number | undefined = tool.dimensions.radius;
      const mass: number | undefined = tool.dimensions.mass;
      assert.ok(radius !== undefined && mass !== undefined, kind);
      assert.equal(
        archetypeExtent(reader, "z", ["shaft"]).low,
        0,
        `${kind} butt on the origin`,
      );
      assert.ok(
        Math.abs(archetypeExtent(reader, "x", ["shaft"]).size - 2 * radius) <=
          1e-12,
        `${kind} diameter`,
      );
      assert.ok(
        Math.abs(archetypeExtent(reader, "y", ["shaft"]).size - 2 * radius) <=
          1e-12,
        `${kind} diameter`,
      );
      assert.ok(
        Math.abs(tool.properties!.mass - mass) <= 1e-12,
        `${kind} mass`,
      );
    }
  });

  test("closes a power grip round only the baton and every grip and tip over the shaft's diameter", (): void => {
    for (const kind of AutoMovieArchetypeCraftTool.KINDS) {
      const { model: tool } = build({ kind });
      const radius: number | undefined = tool.dimensions.radius;
      assert.ok(radius !== undefined, kind);
      const grip = tool.affordances.find(({ id }) => id === "grip")!;
      assert.equal(grip.grip, kind === "baton" ? "power" : "precision", kind);
      assert.ok(
        grip.aperture !== undefined &&
          Math.abs(grip.aperture - 2 * radius) <= 1e-12,
        `${kind} aperture`,
      );
      assert.ok(
        grip.length !== undefined &&
          Math.abs(grip.frame.translation.z - grip.length / 2) <= 1e-12,
        `${kind} grip runs from the butt`,
      );
      const tip = tool.affordances.find(({ id }) => id === "tip")!;
      // A loop tool cuts with its thin wire, not with the shaft's end.
      const touch: number = kind === "loopTool" ? 0.001 : radius;
      assert.ok(
        tip.radius !== undefined && Math.abs(tip.radius - touch) <= 1e-12,
        `${kind} tip disc`,
      );
    }
  });

  test("gives only the knitting needle a stitch surface, and only the sewing needle steel", (): void => {
    for (const kind of AutoMovieArchetypeCraftTool.KINDS) {
      const { model: tool } = build({ kind });
      assert.equal(
        tool.affordances.some((affordance): boolean => affordance.id === "stitch"),
        kind === "knittingNeedle",
        kind,
      );
      assert.equal(tool.material, kind === "needle" ? "steel" : "wood", kind);
    }
  });

  test("takes the kind as its id unless a scene id is given", (): void => {
    for (const kind of AutoMovieArchetypeCraftTool.KINDS) {
      assert.equal(build({ kind }).model.id, kind);
      assert.equal(
        build({ kind, id: `desk/${kind}` }).model.id,
        `desk/${kind}`,
      );
    }
  });
});
