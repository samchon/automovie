import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { LONG_TOOL_INPUTS } from "../../executable/cases/internal/LONG_TOOL_INPUTS";
import { TOOL_INPUTS } from "../../executable/cases/internal/TOOL_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFork } from "../../templates/props/AutoMovieArchetypeFork";
import { AutoMovieArchetypeLadle } from "../../templates/props/AutoMovieArchetypeLadle";
import { AutoMovieArchetypeSpoon } from "../../templates/props/AutoMovieArchetypeSpoon";
import { AutoMovieArchetypeFishingRod } from "../../templates/props/tool/AutoMovieArchetypeFishingRod";
import { AutoMovieArchetypeHandSaw } from "../../templates/props/tool/AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeScrewdriver } from "../../templates/props/tool/AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeTableKnife } from "../../templates/props/tool/AutoMovieArchetypeTableKnife";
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
  const { kind: _kind, mass: kg, ...spoon } = TOOL_INPUTS.spoon;
  assertSteel(assertDetailNear(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeSpoon.part({ ...spoon, kg }),
      { ...options, seed: 7 },
    ),
    ["handle"],
    0.5 * spoon.gripDiameter,
  )("handle"), spoon.gripDiameter);
});

for (const tines of [2, 4])
  test(`high detail narrows the neck of a fork and thins its ${tines} tines`, () => {
    const { kind: _kind, ...fork } = TOOL_INPUTS.fork;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeFork.part({ ...fork, tines }),
        { ...options, seed: 7 },
      ),
      ["handle", "tines"],
      0.4 * fork.bladeWidth,
    );
    assertSteel(points("handle"), fork.gripDiameter);
    const plate = points("tines");
    const low = Math.min(...plate.map(({ y }) => y));
    assert.ok(Math.abs(Math.max(...plate.map(({ y }) => y)) - low - fork.blade) <= 1e-9);
    assert.ok(Math.abs(span(plate, "x", 0, 0) - 0.3 * fork.bladeWidth) <= 1e-6);
    // Half of the outer tines' width is gone where their tips begin to round, and more at the end.
    const tine = fork.bladeWidth / (2 * tines - 1);
    assert.ok(Math.abs(fork.bladeWidth - span(plate, "x", 1, 1) - 0.75 * tine) <= 1e-6);
  });

test("high detail flattens a ladle's handle above its round hook", () => {
  const { kind: _kind, ...ladle } = TOOL_INPUTS.ladle;
  const handle = assertDetailNear(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeLadle.part({ ...ladle }),
      { ...options, seed: 7 },
    ),
    ["handle"],
    0.4 * ladle.gripDiameter,
  )("handle");
  for (const axis of ["x", "z"] as const) assert.ok(span(handle, axis, 0, 0.04) >= 0.98 * ladle.gripDiameter);
  assert.ok(span(handle, "z", 0.12, 0.2) < 0.7 * ladle.gripDiameter);
});

test("high detail grinds the blade of a table knife from a flat back", () => {
  const { kind: _kind, ...knife } = TOOL_INPUTS.knife;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeTableKnife.part({ model: "robertWelch", ...knife }),
      { ...options, seed: 7 },
    ),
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
  assert.ok(span(points("handle"), "x", 0, 1) < 0.9 * knife.gripDiameter);
});

test("high detail flutes the grip of a screwdriver", () => {
  const { kind: _kind, ...screwdriver } = TOOL_INPUTS.screwdriver;
  const handle = assertDetailNear(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeScrewdriver.part({ ...screwdriver }),
      { ...options, seed: 7 },
    ),
    ["handle"],
    0.3 * screwdriver.gripDiameter,
  )("handle");
  const low = Math.min(...handle.map(({ y }) => y));
  const high = Math.max(...handle.map(({ y }) => y));
  const held = handle.filter(({ y }) => Math.abs((y - low) / (high - low) - 0.14) <= 1e-6).map(({ x, z }) => Math.hypot(x, z));
  assert.ok(Math.abs(Math.max(...held) - 0.5 * screwdriver.gripDiameter) <= 1e-9);
  assert.ok(Math.abs(Math.min(...held) - 0.42 * screwdriver.gripDiameter) <= 1e-9);
});

test("high detail gives a saw's grip its horns and a rod's grip its cork swells", () => {
  const { kind: _sawKind, mass: kg, ...sawInputs } = TOOL_INPUTS.saw;
  const saw = assertDetailNear(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeHandSaw.part({ ...sawInputs, kg }),
      { ...options, seed: 7 },
    ),
    ["handle"],
    0.3 * sawInputs.gripDiameter,
  )("handle");
  // The grip runs across the blade, square to X.
  assert.ok(Math.abs(Math.max(...saw.map(({ x }) => x)) - 0.54 * sawInputs.gripDiameter) <= 1e-3 * sawInputs.gripDiameter);
  const { kind: _rodKind, ...rodInputs } = LONG_TOOL_INPUTS.fishingRod;
  const cork = assertDetailNear(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeFishingRod.part({ ...rodInputs }),
      { ...options, seed: 1 },
    ),
    ["handle"],
    0.3 * rodInputs.shaftDiameter,
  )("handle");
  assert.ok(span(cork, "x", 0.49, 0.51) >= 0.99 * rodInputs.shaftDiameter);
  assert.ok(span(cork, "x", 0.17, 0.26) < 0.9 * rodInputs.shaftDiameter);
});
