import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCraftTool } from "./AutoMovieArchetypeCraftTool";

describe("AutoMovieArchetypeCraftTool", (): void => {
  test("draws each tool as a rod along +Z whose diameter and weight are its stated radius and mass", (): void => {
    for (const kind of AutoMovieArchetypeCraftTool.KINDS) {
      const tool = requireArchetypeFixture(AutoMovieArchetypeCraftTool.create({ kind }));
      const radius: number | undefined = tool.dimensions.radius;
      const mass: number | undefined = tool.dimensions.mass;
      assert.ok(radius !== undefined && mass !== undefined, kind);
      assert.equal(archetypeExtent(tool, "z", ["shaft"]).low, 0, `${kind} butt on the origin`);
      assert.ok(Math.abs(archetypeExtent(tool, "x", ["shaft"]).size - 2 * radius) <= 1e-12, `${kind} diameter`);
      assert.ok(Math.abs(archetypeExtent(tool, "y", ["shaft"]).size - 2 * radius) <= 1e-12, `${kind} diameter`);
      assert.ok(Math.abs(tool.body.mass - mass) <= 1e-12, `${kind} mass`);
    }
  });

  test("closes a power grip round only the baton and every grip and tip over the shaft's diameter", (): void => {
    for (const kind of AutoMovieArchetypeCraftTool.KINDS) {
      const tool = requireArchetypeFixture(AutoMovieArchetypeCraftTool.create({ kind }));
      const radius: number | undefined = tool.dimensions.radius;
      assert.ok(radius !== undefined, kind);
      const grip = tool.affordance("grip");
      assert.equal(grip.grip, kind === "baton" ? "power" : "precision", kind);
      assert.ok(grip.aperture !== undefined && Math.abs(grip.aperture - 2 * radius) <= 1e-12, `${kind} aperture`);
      assert.ok(grip.length !== undefined && Math.abs(grip.frame.translation.z - grip.length / 2) <= 1e-12, `${kind} grip runs from the butt`);
      const tip = tool.affordance("tip");
      assert.ok(tip.radius !== undefined && Math.abs(tip.radius - radius) <= 1e-12, `${kind} tip disc`);
    }
  });

  test("gives only the knitting needle a stitch surface, and only the sewing needle steel", (): void => {
    for (const kind of AutoMovieArchetypeCraftTool.KINDS) {
      const tool = requireArchetypeFixture(AutoMovieArchetypeCraftTool.create({ kind }));
      assert.equal(
        tool.affordances.some((affordance): boolean => affordance.id === "stitch"),
        kind === "knittingNeedle",
        kind,
      );
      assert.equal(tool.physicalMaterial, kind === "needle" ? "steel" : "wood", kind);
    }
  });

  test("takes the kind as its id unless a scene id is given", (): void => {
    for (const kind of AutoMovieArchetypeCraftTool.KINDS) {
      assert.equal(requireArchetypeFixture(AutoMovieArchetypeCraftTool.create({ kind })).id, kind);
      assert.equal(requireArchetypeFixture(AutoMovieArchetypeCraftTool.create({ kind, id: `desk/${kind}` })).id, `desk/${kind}`);
    }
  });
});
