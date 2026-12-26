import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { LONG_TOOL_INPUTS } from "../../executable/cases/internal/LONG_TOOL_INPUTS";
import { TOOL_INPUTS } from "../../executable/cases/internal/TOOL_INPUTS";
import { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { AutoMovieArchetypeLadle } from "../../models/props/household/AutoMovieArchetypeLadle";
import { AutoMovieArchetypeSpoon } from "../../models/props/household/AutoMovieArchetypeSpoon";
import { AutoMovieArchetypeFishingRod } from "../../models/props/tool/AutoMovieArchetypeFishingRod";
import { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeScrewdriver } from "../../models/props/tool/AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeTableKnife } from "../../models/props/tool/AutoMovieArchetypeTableKnife";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

/** The span of a part along one axis between two shares of its height. */
const span = (points: Points, axis: "x" | "z", from: number, to: number): number => {
  const low = Math.min(...points.map(({ y }) => y));
  const high = Math.max(...points.map(({ y }) => y));
  const place = (share: number): number => low + share * (high - low);
  const at = points.filter(({ y }) => y >= place(from) - 1e-9 && y <= place(to) + 1e-9).map((point) => point[axis]);
  return Math.max(...at) - Math.min(...at);
};

/** A steel handle is flat and broad at its end and has a waist before the working end. */
function assertSteel(points: Points, diameter: number): void {
  assert.ok(Math.abs(span(points, "x", 0, 0.1) - diameter) <= 1e-2 * diameter);
  assert.ok(span(points, "z", 0, 0.1) < 0.5 * diameter);
  assert.ok(span(points, "z", 0.6, 0.65) > 0.99 * diameter);
  assert.ok(span(points, "x", 0.92, 0.94) < 0.6 * diameter);
}

test("high detail flattens the end of a spoon's handle", () => {
  const { gripDiameter } = TOOL_INPUTS.spoon;
  assertSteel(assertDetailNear(
    (options) => AutoMovieArchetypeSpoon.create({ ...TOOL_INPUTS.spoon, ...options }), ["handle"], 0.5 * gripDiameter,
  )("handle"), gripDiameter);
});

for (const tines of [2, 4])
  test(`high detail narrows the neck of a fork and thins its ${tines} tines`, () => {
    const { gripDiameter, blade, bladeWidth } = TOOL_INPUTS.fork;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeFork.create({ ...TOOL_INPUTS.fork, tines, ...options }),
      ["handle", "tines"],
      0.4 * bladeWidth,
    );
    assertSteel(points("handle"), gripDiameter);
    const plate = points("tines");
    const low = Math.min(...plate.map(({ y }) => y));
    assert.ok(Math.abs(Math.max(...plate.map(({ y }) => y)) - low - blade) <= 1e-9);
    assert.ok(Math.abs(span(plate, "x", 0, 0) - 0.3 * bladeWidth) <= 1e-6);
    // Half of the outer tines' width is gone where their tips begin to round, and more at the end.
    const tine = bladeWidth / (2 * tines - 1);
    assert.ok(Math.abs(bladeWidth - span(plate, "x", 1, 1) - 0.75 * tine) <= 1e-6);
  });

test("high detail flattens a ladle's handle above its round hook", () => {
  const { gripDiameter } = TOOL_INPUTS.ladle;
  const handle = assertDetailNear(
    (options) => AutoMovieArchetypeLadle.create({ ...TOOL_INPUTS.ladle, ...options }), ["handle"], 0.4 * gripDiameter,
  )("handle");
  for (const axis of ["x", "z"] as const) assert.ok(span(handle, axis, 0, 0.04) >= 0.98 * gripDiameter);
  assert.ok(span(handle, "z", 0.12, 0.2) < 0.7 * gripDiameter);
});

test("high detail grinds the blade of a table knife from a flat back", () => {
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeTableKnife.create({ model: "robertWelch", ...TOOL_INPUTS.knife, ...options }),
    ["handle", "blade"],
    0.007,
  );
  const blade = points("blade");
  const back = Math.min(...blade.map(({ z }) => z));
  const edge = Math.max(...blade.map(({ z }) => z));
  const thick = (list: Points): number => Math.max(...list.map(({ x }) => x)) - Math.min(...list.map(({ x }) => x));
  // The edge is an eighth as thick as the body, and the blade is narrower before the bolster.
  assert.ok(thick(blade.filter(({ z }) => z >= edge - 1e-9)) < 0.13 * thick(blade));
  assert.ok(span(blade, "z", 0, 0.03) < 0.8 * (edge - back));
  assert.ok(span(points("handle"), "x", 0, 1) < 0.9 * TOOL_INPUTS.knife.gripDiameter);
});

test("high detail flutes the grip of a screwdriver", () => {
  const { gripDiameter } = TOOL_INPUTS.screwdriver;
  const handle = assertDetailNear(
    (options) => AutoMovieArchetypeScrewdriver.create({ ...TOOL_INPUTS.screwdriver, ...options }), ["handle"], 0.3 * gripDiameter,
  )("handle");
  const low = Math.min(...handle.map(({ y }) => y));
  const high = Math.max(...handle.map(({ y }) => y));
  const held = handle.filter(({ y }) => Math.abs((y - low) / (high - low) - 0.14) <= 1e-6).map(({ x, z }) => Math.hypot(x, z));
  assert.ok(Math.abs(Math.max(...held) - 0.5 * gripDiameter) <= 1e-9);
  assert.ok(Math.abs(Math.min(...held) - 0.42 * gripDiameter) <= 1e-9);
});

test("high detail gives a saw's grip its horns and a rod's grip its cork swells", () => {
  const { gripDiameter } = TOOL_INPUTS.saw;
  const saw = assertDetailNear(
    (options) => AutoMovieArchetypeHandSaw.create({ ...TOOL_INPUTS.saw, ...options }), ["handle"], 0.3 * gripDiameter,
  )("handle");
  // The grip runs across the blade, square to X.
  assert.ok(Math.abs(Math.max(...saw.map(({ x }) => x)) - 0.54 * gripDiameter) <= 1e-3 * gripDiameter);
  const { shaftDiameter } = LONG_TOOL_INPUTS.fishingRod;
  const cork = assertDetailNear(
    (options) => AutoMovieArchetypeFishingRod.create({ ...LONG_TOOL_INPUTS.fishingRod, ...options }, 1), ["handle"], 0.3 * shaftDiameter,
  )("handle");
  assert.ok(span(cork, "x", 0.49, 0.51) >= 0.99 * shaftDiameter);
  assert.ok(span(cork, "x", 0.17, 0.26) < 0.9 * shaftDiameter);
});
