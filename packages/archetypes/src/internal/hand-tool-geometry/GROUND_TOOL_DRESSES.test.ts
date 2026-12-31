import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { LONG_TOOL_INPUTS } from "../../executable/cases/internal/LONG_TOOL_INPUTS";
import { OWN_LONG_TOOL_INPUTS } from "../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBroom } from "../../templates/props/tool/AutoMovieArchetypeBroom";
import { AutoMovieArchetypeForestAxe } from "../../templates/props/tool/AutoMovieArchetypeForestAxe";
import { AutoMovieArchetypeMop } from "../../templates/props/tool/AutoMovieArchetypeMop";
import { AutoMovieArchetypeRake } from "../../templates/props/tool/AutoMovieArchetypeRake";
import { AutoMovieArchetypeShovel } from "../../templates/props/tool/AutoMovieArchetypeShovel";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

/** The greatest radius about the tool's axis of the points between two heights. */
const radius = (points: Points, low: number, high: number): number =>
  Math.max(...points.filter(({ y }) => y >= low && y <= high).map(({ x, z }) => Math.hypot(x, z)));

/** The span along one axis of the points between two values of another. */
const span = (points: Points, axis: "x" | "y" | "z", by: "x" | "y" | "z", low: number, high: number): number => {
  const at = points.filter((point) => point[by] >= low && point[by] <= high).map((point) => point[axis]);
  return Math.max(...at) - Math.min(...at);
};

/** A pole stands in a wider socket, keeps its full width under the hands and has a round butt. */
function assertPole(points: Points, diameter: number, foot: number, end: number): void {
  assert.ok(Math.abs(radius(points, foot, foot + 1.5 * diameter) - 0.63 * diameter) <= 1e-3 * diameter);
  assert.ok(Math.abs(radius(points, end - diameter, end) - 0.5 * diameter) <= 1e-3 * diameter);
  assert.ok(radius(points, end - 1e-6, end) <= 0.21 * diameter);
}

for (const params of [LONG_TOOL_INPUTS.broom, OWN_LONG_TOOL_INPUTS.broom])
  test(`high detail rounds the back of a ${params.width} m broom and spreads its tufts at the floor`, () => {
    const { kind: _kind, mass: kg, ...rest } = params;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeBroom.part({ ...rest, kg }),
        { ...options, seed: 7 },
      ),
      ["head", "tuftA", "tuftB", "tuftC", "tuftD", "shaft"],
      0.02,
    );
    const head = points("head");
    const [low, high] = [Math.min(...head.map(({ y }) => y)), Math.max(...head.map(({ y }) => y))];
    const middle = head.filter(({ x }) => Math.abs(x) <= 0.47 * params.width);
    assert.ok(span(middle, "z", "y", high - 1e-6, high) <= 0.21 * span(middle, "z", "y", low, high));
    assert.ok(span(middle, "z", "y", low, low + 1e-6) >= 0.99 * span(middle, "z", "y", low, high));
    assertPole(points("shaft"), params.shaftDiameter, high, params.length);
  });

for (const params of [LONG_TOOL_INPUTS.mop, OWN_LONG_TOOL_INPUTS.mop])
  test(`high detail rounds the pad and the joint of a ${params.width} m mop`, () => {
    const { kind: _kind, mass: kg, ...rest } = params;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeMop.part({ ...rest, kg }),
        { ...options, seed: 7 },
      ),
      ["head", "foot", "cross", "shaft"],
      0.02,
    );
    const pad = points("head");
    const top = Math.max(...pad.map(({ y }) => y));
    // Its upper face is smaller than its middle by the round on every side.
    const lost = params.width - span(pad, "x", "y", top - 1e-6, top);
    assert.ok(lost > 0.5 * top && lost < 0.9 * top);
    const shaft = points("shaft");
    assertPole(shaft, params.shaftDiameter, Math.min(...shaft.map(({ y }) => y)), params.length);
  });

for (const params of [LONG_TOOL_INPUTS.shovel, OWN_LONG_TOOL_INPUTS.shovel])
  test(`high detail gives a ${params.width} m shovel a socket and a swelled grip`, () => {
    const { kind: _kind, mass: kg, ...rest } = params;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeShovel.part({ ...rest, kg }),
        { ...options, seed: 7 },
      ),
      ["tread", "shaft", "grip"],
      0.01,
    );
    const shaft = points("shaft");
    const foot = Math.min(...shaft.map(({ y }) => y));
    assert.ok(Math.abs(radius(shaft, foot, foot + 0.6 * params.shaftDiameter) - 0.65 * params.shaftDiameter) <= 1e-4);
    const grip = points("grip");
    const wide = 0.05 * params.crossbar;
    assert.ok(span(grip, "y", "x", -wide, wide) > 1.2 * span(grip, "y", "x", 0.45 * params.crossbar, params.crossbar));
  });

for (const params of [OWN_LONG_TOOL_INPUTS.rake, OWN_LONG_TOOL_INPUTS.hoe])
  test(`high detail thins the working end of a ${params.kind}`, () => {
    const { mass: kg, ...rest } = params;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeRake.part({ ...rest, kg }),
        { ...options, seed: 7 },
      ),
      ["head", "tines", "handle"],
      0.025,
    );
    const tines = points("tines");
    if (params.kind === "hoe") {
      assert.ok(Math.abs(span(tines, "z", "y", 0, 1e-6) - 0.2 * params.thickness) <= 1e-6);
      assert.ok(span(tines, "z", "y", 0.98 * params.bladeHeight, params.bladeHeight) >= 0.99 * params.thickness);
    } else {
      // The outer tine keeps its outer side at the root and leaves it toward the tip.
      const front = Math.max(...tines.map(({ z }) => z));
      const tine = params.width / (params.tines + 3 * (params.tines - 1));
      const lost = params.width - span(tines, "x", "z", front - 1e-6, front);
      assert.ok(Math.abs(lost - tine * (1 - 0.5 * 0.45)) <= 1e-6);
    }
    assertPole(points("handle"), params.handleDiameter, "bladeHeight" in params ? params.bladeHeight : params.headSize, params.length);
  });

for (const params of [LONG_TOOL_INPUTS.forestAxe, OWN_LONG_TOOL_INPUTS.forestAxe])
  test(`high detail forges the head of a forest axe${"edge" in params ? " of its author's sizes" : ""}`, () => {
    const { kind: _kind, ...rest } = params;
    const axeParams = "mass" in rest
      ? (() => {
          const { mass: kg, ...sizes } = rest;
          return { ...sizes, kg };
        })()
      : rest;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeForestAxe.part(axeParams),
        { ...options, seed: 1 },
      ),
      ["head"],
      0.02,
    )("head");
    const [back, front] = [Math.min(...points.map(({ z }) => z)), Math.max(...points.map(({ z }) => z))];
    const edge = span(points, "y", "z", front - 1e-6, front);
    // The bit flares out of narrower cheeks, and swells between them and its edge.
    assert.ok(span(points, "y", "z", back + 0.3 * (front - back), back + 0.5 * (front - back)) < 0.95 * edge);
    assert.ok(span(points, "x", "z", front - 1e-6, front) < 0.25 * span(points, "x", "z", back, front));
  });
