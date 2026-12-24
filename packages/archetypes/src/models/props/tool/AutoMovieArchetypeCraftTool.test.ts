import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { OWN_CRAFT_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_CRAFT_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeCraftTool } from "./AutoMovieArchetypeCraftTool";

const location = {
  file: "src/models/props/tool/AutoMovieArchetypeCraftTool.test.ts",
  line: 9,
  column: 18,
} as const;

function build(
  params:
    | Omit<AutoMovieArchetypeCraftTool.INamedParams, "location">
    | Omit<AutoMovieArchetypeCraftTool.IFormedParams, "location">,
) {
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
      // A sewing needle's butt is its eye.
      assert.ok(
        Math.abs(archetypeExtent(reader, "z").low) <= 1e-12,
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
      // A loop tool cuts with its thin wire, the others with their narrowed end.
      const touch: number | undefined =
        tool.dimensions[kind === "loopTool" ? "wire" : "tipRadius"];
      assert.ok(touch !== undefined && touch < radius, `${kind} narrows`);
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

  test("builds each tool at its author's sizes from the butt to the tip", (): void => {
    for (const kind of AutoMovieArchetypeCraftTool.KINDS)
      for (const own of [{}, OWN_CRAFT_TOOL_INPUTS[kind]]) {
        const { model, reader } = build({ kind, ...own });
        const size = model.dimensions;
        for (const [name, value] of Object.entries(own))
          assert.equal(size[name], value, `${kind} ${name}`);
        const same = (actual: number, expected: number, label: string): void =>
          assert.ok(Math.abs(actual - expected) <= 1e-9, `${kind} ${label}: ${actual}, not ${expected}`);
        const part = (axis: "x" | "z", id: string) => archetypeExtent(reader, axis, [id]);
        same(archetypeExtent(reader, "z").low, 0, "butt");
        same(archetypeExtent(reader, "z").high, size.length!, "tip");
        same(part("x", "shaft").size, 2 * size.radius!, "shaft");
        same(Object.values(model.masses).reduce((sum, mass) => sum + mass, 0), size.mass!, "mass");
        if (kind === "loopTool") {
          same(part("x", "loop").size, 2 * (size.loop! + size.wire!), "loop");
          same(part("z", "shaft").high, size.length! - 2 * size.loop! - size.wire!, "shaft into the wire");
          continue;
        }
        const end: string = kind === "paintbrush" ? "hairs" : "point";
        same(part("z", end).size, size.tipLength!, "tip's length");
        if (kind === "paintbrush") {
          same(part("z", "ferrule").high, size.length! - size.tipLength!, "ferrule to the hairs");
          same(part("z", "ferrule").size, size.ferrule!, "ferrule");
        }
        if (kind === "knittingNeedle" || "knob" in own) {
          same(part("x", "knob").size, 2 * size.knob!, "knob");
          same(part("z", "knob").size, size.knobLength!, "knob's length");
        }
        const grip = model.affordances.find(({ id }) => id === "grip")!;
        same(grip.length!, size.grip!, "held run");
        same(
          grip.aperture!,
          2 * (kind === "baton" && size.knob !== undefined ? size.knob : size.radius!),
          "held thickness",
        );
      }
  });

  test("pierces only the sewing needle, with an eye a thread passes", (): void => {
    for (const own of [{}, OWN_CRAFT_TOOL_INPUTS.needle]) {
      const needle = AutoMovieArchetypeCraftTool.create({ location, kind: "needle", ...own });
      const { model } = build({ kind: "needle", ...own });
      const eye = model.affordances.find(({ id }) => id === "eye")!;
      const { radius } = model.dimensions;
      const crossed = crossedFaces(needle);
      const through = (x: number): number => {
        const at = { x, z: eye.frame.translation.z };
        return crossed(["eye", "shaft"], { ...at, y: 0.01 }, { ...at, y: -0.01 });
      };
      assert.equal(through(0), 0, "the thread passes");
      assert.equal(through(0.75 * radius!), 2, "beside the eye");
    }
    for (const kind of AutoMovieArchetypeCraftTool.KINDS)
      assert.equal(
        build({ kind }).model.affordances.some(({ id }): boolean => id === "eye"),
        kind === "needle",
        kind,
      );
  });

  test("reports sizes that leave no tool to hold and sizes of another kind", (): void => {
    for (const [kind, change, reason] of [
      ["paintbrush", { ferrule: 0.13 }, "The hand holds the shaft behind its ferrule."],
      ["baton", { tipRadius: 0.004 }, "The tip is no thicker than its shaft."],
      ["baton", { tipLength: 0.32 }, "The hand holds the shaft behind its tip."],
      ["needle", { eye: 0.05 }, "The shaft runs between the eye and the working end."],
      ["knittingNeedle", { stitch: 0.01 }, "A stitch sits behind the point."],
      ["loopTool", { loop: 0.04 }, "The hand holds the shaft behind the loop."],
      ["loopTool", { wire: 0.03 }, "The wire stands round an open loop."],
    ] as const)
      assertArchetypeFault(
        AutoMovieArchetypeCraftTool.create({
          location,
          kind,
          ...OWN_CRAFT_TOOL_INPUTS[kind],
          ...change,
        }),
        reason,
      );
    for (const [kind, size, label] of [
      ["baton", { eye: 0.004 }, "a baton has no eye"],
      ["baton", { knobLength: 0.04 }, "a plain baton has no bulb"],
      ["needle", { ferrule: 0.02 }, "a needle has no ferrule"],
    ] as const)
      assert.ok(
        !compiler.model.compile(
          AutoMovieArchetypeCraftTool.create({ location, kind, ...size }),
        ).success,
        label,
      );
  });

  test("builds a tool with no name here from its parts and reports a size it leaves out", (): void => {
    // A steel bodkin: a needle's eye behind a blunt point, held like an awl.
    const sizes = {
      length: 0.08, radius: 0.0012, grip: 0.03, mass: 0.002, tipLength: 0.012,
      tipRadius: 0.0006, eye: 0.006,
    } as const;
    const form = {
      ...AutoMovieArchetypeCraftTool.FORMS.needle,
      name: "bodkin",
      grip: "power",
    } as const;
    const { model, reader } = build({ form, ...sizes });
    assert.equal(model.id, "craft-tool");
    assert.equal(model.material, "steel");
    assert.ok(Math.abs(archetypeExtent(reader, "z").high - sizes.length) <= 1e-9);
    assert.equal(model.affordances.find(({ id }) => id === "grip")!.grip, "power");
    assert.ok(model.affordances.some(({ id }) => id === "eye"));
    const { eye: _eye, ...rest } = sizes;
    assertArchetypeFault(
      AutoMovieArchetypeCraftTool.create({ location, form, ...rest }),
      "The bodkin has a stated eye.",
    );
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
