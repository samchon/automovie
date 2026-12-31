import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCraftTool } from "../../templates/props/tool/AutoMovieArchetypeCraftTool";
import { AutoMovieArchetypeFoldingKnife } from "../../templates/props/tool/AutoMovieArchetypeFoldingKnife";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import { CRAFT_TOOL_SIZES } from "./CRAFT_TOOL_SIZES";
import { FOLDING_KNIFE_SIZE } from "./FOLDING_KNIFE_SIZE";

type Points = readonly IAutoMovieVector3[];

const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));

/** The points between two heights along the tool. */
const run = (points: Points, from: number, to: number): Points => points.filter(({ z }) => z >= from && z <= to);

test("high detail turns the handle of a brush and crimps its ferrule", () => {
  const { radius, length, tipLength, ferrule } = CRAFT_TOOL_SIZES.paintbrush;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeCraftTool.part({ kind: "paintbrush" }),
      { ...options, seed: 7 },
    ),
    ["shaft", "ferrule"],
    0.6 * radius!,
  );
  const shaft = points("shaft");
  assert.ok(Math.abs(reach(run(shaft, 0, 0.12), "x") - 2 * radius!) <= 1e-9);
  const end = Math.max(...shaft.map(({ z }) => z));
  assert.ok(reach(run(shaft, 0.6 * end, 0.7 * end), "x") < 1.6 * radius!);
  const sleeve = points("ferrule");
  assert.ok(Math.abs(reach(sleeve, "z") - ferrule!) <= 1e-9);
  const start = length! - tipLength! - ferrule!;
  const crimp = run(sleeve, start + 0.255 * ferrule!, start + 0.305 * ferrule!);
  assert.ok(Math.abs(reach(crimp, "x") - 0.92 * reach(sleeve, "x")) <= 1e-9);
});

test("high detail rounds the butt of a loop tool and the knob of a knitting needle", () => {
  const { radius } = CRAFT_TOOL_SIZES.loopTool;
  const shaft = assertDetailNear(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeCraftTool.part({ kind: "loopTool" }),
      { ...options, seed: 7 },
    ),
    ["shaft"],
    0.6 * radius!,
  )("shaft");
  assert.ok(reach(run(shaft, -1e-9, 1e-9), "x") <= 1e-9);
  const { knob, knobLength } = CRAFT_TOOL_SIZES.knittingNeedle;
  const stop = assertDetailNear(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeCraftTool.part({ kind: "knittingNeedle" }),
      { ...options, seed: 7 },
    ),
    ["knob"],
    0.6 * knob!,
  )("knob");
  assert.ok(Math.abs(reach(run(stop, 0.49 * knobLength!, 0.51 * knobLength!), "x") - 2 * knob!) <= 1e-9);
});

for (const share of [0.7, 1.3])
  test(`high detail rounds the scales and grinds the blade of a folding knife ${share} times as long`, () => {
    const { blade, handle, width, thickness, bladeThickness } = FOLDING_KNIFE_SIZE;
    const sizes = { blade: share * blade!, handle: share * handle! };
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeFoldingKnife.part({ ...sizes }),
        { ...options, seed: 7 },
      ),
      ["scaleLeft", "scaleRight", "blade", "pin", "stud"],
      0.4 * thickness!,
      [{ blade: [180] }],
    );
    for (const [part, side] of [["scaleLeft", 1], ["scaleRight", -1]] as const) {
      const scale = points(part);
      const outer = scale.filter(({ x }) => Math.abs(side * x - 0.5 * thickness!) <= 1e-9);
      // The outer face stands back from the edges by three tenths of half the thickness.
      assert.ok(Math.abs(reach(outer, "y") - width! + 0.3 * thickness!) <= 1e-9);
      assert.ok(Math.abs(reach(scale, "z") - sizes.handle) <= 1e-9);
    }
    const steel = points("blade");
    assert.ok(Math.abs(reach(steel, "x") - bladeThickness!) <= 1e-9);
    // Folded, its edge lies below, thinner than its body.
    const low = Math.min(...steel.map(({ y }) => y));
    const pivot = Math.max(...steel.map(({ z }) => z));
    const edge = steel.filter(({ y, z }) => y <= low + 1e-9 && z < pivot - 0.4 * sizes.blade);
    assert.ok(edge.length && reach(edge, "x") < 0.5 * bladeThickness!);
  });
