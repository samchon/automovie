import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OTHER_KIND_REASON } from "../../../executable/cases/internal/OTHER_KIND_REASON";
import { OWN_CRAFT_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_CRAFT_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeCraftTool } from "./AutoMovieArchetypeCraftTool";

describe("AutoMovieArchetypeCraftTool", (): void => {
  test("builds each tool at its author's sizes from the butt to the tip", (): void => {
    for (const kind of AutoMovieArchetypeCraftTool.KINDS) {
      const size: AutoMovieArchetypeCraftTool.ISize = OWN_CRAFT_TOOL_INPUTS[kind];
      const { model, reader } = prepareStationery(AutoMovieArchetypeCraftTool.create({ kind, ...size }));
      const same = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-9, `${kind} ${label}: ${actual}, not ${expected}`);
      const part = (axis: "x" | "z", id: string) => archetypeExtent(reader, axis, [id]);
      same(archetypeExtent(reader, "z").low, 0, "butt");
      same(archetypeExtent(reader, "z").high, size.length!, "tip");
      same(part("x", "shaft").size, 2 * size.radius!, "shaft");
      same(Object.values(model.masses).reduce((sum, mass) => sum + mass, 0), size.mass!, "mass");
      assert.equal(model.material, kind === "needle" ? "steel" : "wood", kind);
      const has = (id: string): boolean => model.affordances.some((site) => site.id === id);
      assert.equal(has("stitch"), kind === "knittingNeedle", `${kind} stitch`);
      assert.equal(has("eye"), kind === "needle", `${kind} eye`);
      // A loop tool cuts with its thin wire, the others with their narrowed end.
      same(stationerySite(model, "tip").radius!, (size.wire ?? size.tipRadius)!, "tip disc");
      const grip = stationerySite(model, "grip");
      same(grip.length!, size.grip!, "held run");
      same(grip.aperture!, 2 * (kind === "baton" ? size.knob! : size.radius!), "held thickness");
      if (kind === "loopTool") {
        same(part("x", "loop").size, 2 * (size.loop! + size.wire!), "loop");
        same(part("z", "shaft").high, size.length! - 2 * size.loop! - size.wire!, "shaft into the wire");
        continue;
      }
      same(part("z", kind === "paintbrush" ? "hairs" : "point").size, size.tipLength!, "tip's length");
      if (kind === "paintbrush") {
        same(part("z", "ferrule").high, size.length! - size.tipLength!, "ferrule to the hairs");
        same(part("z", "ferrule").size, size.ferrule!, "ferrule");
      }
      if (size.knob !== undefined) {
        same(part("x", "knob").size, 2 * size.knob, "knob");
        same(part("z", "knob").size, size.knobLength!, "knob's length");
      }
    }
  });

  test("pierces the sewing needle with an eye a thread passes", (): void => {
    const needle = AutoMovieArchetypeCraftTool.create({ kind: "needle", ...OWN_CRAFT_TOOL_INPUTS.needle });
    const z: number = stationerySite(prepareStationery(needle).model, "eye").frame.translation.z;
    const crossed = crossedFaces(needle);
    const through = (x: number): number =>
      crossed(["eye", "shaft"], { x, y: 0.01, z }, { x, y: -0.01, z });
    assert.equal(through(0), 0, "the thread passes");
    assert.equal(through(0.75 * OWN_CRAFT_TOOL_INPUTS.needle.radius), 2, "beside the eye");
  });

  test("reports sizes that leave no tool to hold and sizes of another kind", (): void => {
    for (const [kind, change, reason] of [
      ["baton", { tipLength: 0.32 }, "The hand holds the shaft behind its tip."],
      ["loopTool", { loop: 0.04 }, "The hand holds the shaft behind the loop."],
      ["baton", { eye: 0.004 }, OTHER_KIND_REASON],
      ["needle", { ferrule: 0.02 }, OTHER_KIND_REASON],
    ] as const)
      assertArchetypeFault(
        AutoMovieArchetypeCraftTool.create({ kind, ...OWN_CRAFT_TOOL_INPUTS[kind], ...change }),
        reason,
      );
    assertArchetypeFault(
      AutoMovieArchetypeCraftTool.create({ kind: "baton", knobLength: 0.04 }),
      OTHER_KIND_REASON,
    );
  });

  test("reports a size that a tool with no name here leaves out", (): void => {
    // A steel bodkin: a needle's eye behind a blunt point.
    assertArchetypeFault(
      AutoMovieArchetypeCraftTool.create({
        form: { ...AutoMovieArchetypeCraftTool.FORMS.needle, name: "bodkin" },
        length: 0.08, radius: 0.0012, grip: 0.03, mass: 0.002, tipLength: 0.012,
        tipRadius: 0.0006,
      }),
      "The bodkin has a stated eye.",
    );
  });
});
