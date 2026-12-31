import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeScissors } from "../../templates/props/tool/AutoMovieArchetypeScissors";
import { AutoMovieArchetypeShavingRazor } from "../../templates/props/tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeSpinningRod } from "../../templates/props/tool/AutoMovieArchetypeSpinningRod";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import { SCISSORS_SIZE } from "./SCISSORS_SIZE";
import { SPINNING_ROD_BUILD } from "./SPINNING_ROD_BUILD";

type Points = readonly IAutoMovieVector3[];

const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));

/** Of the least and the greatest length and width of the pair. */
for (const share of [0.6, 1.4])
  test(`high detail grinds the blades of scissors ${share} times as large and rounds their bows`, () => {
    const { thickness, overlap, ring, bow, length, blade, bladeWidth } = SCISSORS_SIZE;
    const fixed = { length: share * length, blade: share * blade, bladeWidth: share * bladeWidth };
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeScissors.part({ ...fixed }),
        { ...options, seed: 7 },
      ),
      ["screw", "ring-finger", "ring-thumb", "blade-lower", "blade-upper"],
      0.3 * bow,
    );
    // The outer side of a half is narrower than the side on the other half.
    for (const [part, side] of [["blade-lower", -1], ["blade-upper", 1]] as const) {
      const steel = points(part);
      const [inner, outer] = [0, side * thickness].map((y) => steel.filter((point) => Math.abs(point.y - y) <= 1e-9));
      assert.ok(Math.max(...inner!.map(({ z }) => z)) - Math.max(...outer!.map(({ z }) => z)) >= 0.29 * overlap);
    }
    const finger = points("ring-finger");
    assert.ok(Math.abs(reach(finger, "x") - ring - 2 * bow) <= 1e-9);
    // The rim is round, so its top is a line midway through its breadth.
    const top = Math.max(...finger.map(({ y }) => y));
    const crest = finger.filter(({ y }) => y >= top - 1e-9);
    assert.ok(Math.abs(reach(crest, "x") - ring - bow) <= 1e-9);
  });

test("high detail ribs the handle of a razor and gives its cartridge a guard", () => {
  const { width, headWidth, headHeight } = AutoMovieArchetypeShavingRazor.REFERENCE;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeShavingRazor.part({
        ...AutoMovieArchetypeShavingRazor.REFERENCE, length: 0.14, kg: 0.04,
      }),
      { ...options, seed: 7 },
    ),
    ["handle", "head"],
    0.3 * width,
  );
  const handle = points("handle");
  assert.ok(Math.abs(reach(handle, "x") - width) <= 1e-9);
  const cartridge = points("head");
  const top = Math.max(...cartridge.map(({ y }) => y));
  // Of the cartridge only the bed, the fins and the strip reach its top.
  assert.ok(reach(cartridge.filter(({ y }) => y >= top - 1e-9), "x") < 0.95 * headWidth);
  assert.ok(Math.abs(reach(cartridge, "y") - headHeight) <= 1e-9);
});

for (const bow of [undefined, 0.3])
  test(`high detail dresses the grip and the reel of a rod that ${bow ? "bends" : "is stiff"}`, () => {
    const { gripDiameter, mass: kg, maximumLength: _max, ...ref } = AutoMovieArchetypeSpinningRod.REFERENCE;
    const { spool, knobDiameter } = SPINNING_ROD_BUILD;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeSpinningRod.part({
          ...ref, gripDiameter, kg, ...(bow !== undefined && { bow }),
        }),
        { ...options, seed: 7 },
      ),
      ["butt-grip", "reel", "spool", "knob", "stem", "axle", "arm"],
      0.4 * gripDiameter,
    );
    const cork = points("butt-grip");
    const height = Math.max(...cork.map(({ y }) => y));
    const narrow = cork.filter(({ y }) => y > 0.88 * height);
    assert.ok(Math.abs(reach(cork, "x") - gripDiameter) <= 1e-9);
    assert.ok(reach(narrow, "x") < 0.9 * gripDiameter);
    assert.ok(Math.abs(reach(points("spool"), "x") - spool) <= 1e-9);
    assert.ok(Math.abs(reach(points("knob"), "z") - knobDiameter) <= 1e-9);
  });
