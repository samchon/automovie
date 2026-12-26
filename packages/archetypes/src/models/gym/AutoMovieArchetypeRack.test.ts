import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeRack } from "./AutoMovieArchetypeRack";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

function prepare(seed: number, pin?: number, barDiameter = 0.028) {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeRack.create({ ...GYM_INPUTS.rack, pin, barDiameter }, seed),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  const rest = publication.model.affordances.find(({ id }) => id === "rest");
  assert.ok(rest);
  return { reader, rest };
}

describe("AutoMovieArchetypeRack", (): void => {
  test("rests the bar's axis at the rest height across hooks on the two uprights a rack's width apart, each hook's lip under the bar", (): void => {
    const rack = prepare(1, 12);
    const rest = rack.rest;
    assert.ok(Math.abs(rest.frame.translation.y - 1.3) <= 1e-12, "the rest height");
    const centre = (id: string): number => {
      const x = archetypeExtent(rack.reader, "x", [id]);
      return (x.low + x.high) / 2;
    };
    assert.ok(Math.abs(centre("upright-left") - centre("upright-right") - GYM_INPUTS.rack.width) <= 1e-12, "the uprights a width apart");
    assert.ok(Math.abs((rest.width ?? 0) - GYM_INPUTS.rack.width) <= 1e-12, "the bar spans between them");
    for (const side of ["left", "right"]) {
      assert.ok(Math.abs(centre(`hook-${side}`) - centre(`upright-${side}`)) <= 1e-12, `${side} hook on its upright`);
      assert.ok(archetypeExtent(rack.reader, "y", [`hook-${side}`]).high < 1.3, `${side} lip under the bar's axis`);
      assert.ok(archetypeExtent(rack.reader, "z", [`hook-${side}`]).low < archetypeExtent(rack.reader, "z", [`upright-${side}`]).low, `${side} toward the lifter at -Z`);
    }
  });

  test("locates both shaft sizes over their hooks from the first pin to the last and reports fractional holes", (): void => {
    // 25 mm apart from 1.00 m, the rule book's lowest rest, to its highest at 1.70 m.
    for (const [pin, diameter, height] of [[0, 0.028, 1], [13, 0.025, 1.325], [28, 0.028, 1.7]] as const) {
      const { reader, rest } = prepare(1, pin, diameter);
      assert.ok(Math.abs(rest.frame.translation.y - height) <= 1e-12, `pin ${pin}`);
      for (const side of ["left", "right"]) {
        const hook = archetypeExtent(reader, "y", [`hook-${side}`]);
        assert.ok(Math.abs(hook.high + diameter / 2 - height) <= 1e-12, `pin ${pin} ${side}`);
      }
    }
    const result = compiler.model.compile(AutoMovieArchetypeRack.create({
      ...GYM_INPUTS.rack, pin: 12.5,
    }, 1));
    assert.ok(requireDrawnFaults(result).some(({ segments }) => segments.at(-1) === "pin"));
  });

  test("stands each upright on the floor at the rack's full height", (): void => {
    const rack = prepare(2);
    for (const side of ["left", "right"]) {
      const y = archetypeExtent(rack.reader, "y", [`upright-${side}`]);
      assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - GYM_INPUTS.rack.height) <= 1e-12, side);
    }
  });

  test("stands on feet that a crossbar ties behind, with a hole behind every hook", (): void => {
    for (const row of [{}, { front: 0.45, rear: 0.7, width: 1.25, post: 0.075 }]) {
      const { reader, model } = prepareArchetype(
        AutoMovieArchetypeRack.create({ ...GYM_INPUTS.rack, pin: 4, ...row }), { tables: ["extent", "crossings"], sites: [] },
      );
      const { front, rear, width, post } = model.dimensions as Record<string, number>;
      // Along the lifter's view through an upright, at the middle of the hook and half a pitch above it.
      const metal = (y: number): number => requireArchetypeFixture(reader.read({
        type: "crossings", state: {}, parts: ["upright-left"],
        from: { at: { x: width! / 2, y, z: -1 } }, to: { at: { x: width! / 2, y, z: 1 } },
      })).count;
      const plate = archetypeExtent(reader, "y", ["hook-left"]);
      const hole: number = (plate.low + plate.high) / 2;
      assert.deepEqual([metal(hole), metal(hole + 0.0125)], [0, 2], "bored behind the hook, and whole between two holes");
      for (const side of ["left", "right"]) {
        const upright = archetypeExtent(reader, "z", [`upright-${side}`]);
        const ahead = archetypeExtent(reader, "z", [`foot-front-${side}`]);
        const behind = archetypeExtent(reader, "z", [`foot-rear-${side}`]);
        assertNear(ahead.high, upright.low, `${side} front foot at its upright`);
        assertNear(ahead.size, front!, `${side} front foot`);
        assertNear(behind.low, upright.high, `${side} rear foot at its upright`);
        assertNear(behind.size, rear!, `${side} rear foot`);
        for (const foot of ["front", "rear"])
          assertNear(archetypeExtent(reader, "y", [`foot-${foot}-${side}`]).low, 0, `${side} ${foot} on the floor`);
      }
      const tie = archetypeExtent(reader, "x", ["tie"]);
      assertNear(tie.size, width! - post!, "the tie fills the room between the feet");
      assertNear(archetypeExtent(reader, "z", ["tie"]).high, archetypeExtent(reader, "z").high, "at the rear end");
    }
  });

  test("holds a bar on another rack's own holes and catches it on arms under the hooks", (): void => {
    const own = {
      ...GYM_INPUTS.rack, height: 1.5, lowest: 0.4, pitch: 0.05, pins: 20, hole: 0.025, barDiameter: 0.05,
      safety: { height: 0.6, reach: 0.55, thickness: 0.04 },
    } as const;
    for (const pin of [7, 19]) {
      const { reader, site, affordance } = prepareArchetype(AutoMovieArchetypeRack.create({ ...own, pin }));
      const height = 0.4 + 0.05 * pin;
      assertNear(site("rest").y, height, "rest");
      assertNear(affordance("pin").travel!, 0.4 + 0.05 * 19 - height, "pin travel to highest");
      assertNear(affordance("pin").reverse!, height - 0.4, "pin reverse to lowest");
      assertNear(archetypeExtent(reader, "y", ["hook-left"]).high, height - 0.025, "hook under the bar");
      assertNear(site("safety").y, 0.6, "arms");
      assertNear(affordance("safety").depth!, 0.55, "arm's reach");
      for (const side of ["left", "right"]) {
        const arm = archetypeExtent(reader, "z", [`safety-${side}`]);
        assertNear(arm.high, archetypeExtent(reader, "z", [`upright-${side}`]).low, `${side} arm at its upright`);
        assertNear(archetypeExtent(reader, "y", [`safety-${side}`]).high, 0.6, `${side} arm's top`);
      }
    }
    assertArchetypeFault(AutoMovieArchetypeRack.create({ ...own, pin: 20 }), /^Value outside .*IPF Technical Rules Book/);
    assertArchetypeFault(AutoMovieArchetypeRack.create({ ...own, pin: 2 }), /safety arms stand below the hooks/);
    assertArchetypeFault(AutoMovieArchetypeRack.create({ ...own, pin: 7, hole: 0.055 }), /between two holes/);
    assertArchetypeFault(AutoMovieArchetypeRack.create({ ...own, pin: 7, height: 1.3 }), /posts carry the highest pin/);
    assertArchetypeFault(AutoMovieArchetypeRack.create({ ...own, pin: 7, lowest: 0.02 }), /hook-left\S* reaches .* below/);
  });
});
