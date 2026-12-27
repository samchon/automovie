import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

const { REFERENCE } = AutoMovieArchetypePackingTools;
const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));

for (const share of [0.8, 1.5])
  test(`high detail grooves the shell of a cutter ${share} times as long and scores its blade`, () => {
    const { bodyLength, bodyWidth, bodyThickness, bladeThickness, bladeLength } = REFERENCE.boxCutter;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePackingTools.create({
        kind: "boxCutter", ...REFERENCE.boxCutter, bodyLength: share * bodyLength, bladeLength: share * bladeLength, ...options,
      }),
      ["body", "blade", "slider"],
      0.12 * bodyThickness,
      [{ bladeSlider: [REFERENCE.boxCutter.sliderTravel] }],
    );
    const body = points("body");
    const waist = body.filter(({ z }) => z > 0.12 * share * bodyLength && z < 0.42 * share * bodyLength);
    const widths = new Set(waist.map(({ x }) => Math.abs(x)).filter((x) => x > 0.4 * bodyWidth));
    // The crest between two grooves is as wide as the body, and a groove is 0.045 thicknesses deep.
    assert.ok([...widths].some((x) => Math.abs(x - 0.5 * bodyWidth) <= 1e-9));
    assert.ok([...widths].some((x) => Math.abs(x - 0.5 * bodyWidth + 0.045 * bodyThickness) <= 1e-9));
    // The core between the sections of the blade is thinner than they are.
    const steel = points("blade");
    const levels = [...new Set(steel.map(({ y }) => Math.round(1e8 * y)))].sort((a, b) => a - b);
    assert.equal(levels.length, 4);
    assert.ok(Math.abs(1e-8 * (levels[3]! - levels[0]!) - bladeThickness) <= 2e-8);
    assert.ok(Math.abs(1e-8 * (levels[2]! - levels[1]!) - 0.6 * bladeThickness) <= 2e-8);
  });

test("high detail shapes the handle of a tape gun for four fingers", () => {
  const { handleDepth, handleLength, coreDiameter } = REFERENCE.packingTapeDispenser;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypePackingTools.create({
      kind: "packingTapeDispenser", ...REFERENCE.packingTapeDispenser, ...options,
    }),
    ["handle", "plate", "axle", "pin", "hub", "roller"],
    0.15 * handleDepth,
  );
  const front = (at: number): number => Math.max(
    ...points("handle").filter(({ y }) => Math.abs(y - at * handleLength) <= 1e-9).map(({ z }) => z));
  for (const finger of [0.21, 0.41, 0.61, 0.81]) assert.ok(Math.abs(front(finger) - 0.42 * handleDepth) <= 1e-9);
  assert.ok(Math.abs(front(0.51) - 0.5 * handleDepth) <= 1e-9);
  assert.ok(Math.abs(reach(points("hub"), "y") - coreDiameter) <= 1e-9);
});
