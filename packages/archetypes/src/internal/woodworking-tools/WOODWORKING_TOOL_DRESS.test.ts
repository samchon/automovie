import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

const { REFERENCE } = AutoMovieArchetypeWoodworkingTool;
const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));
const level = (points: Points, y: number): Points => points.filter((point) => Math.abs(point.y - y) <= 1e-9);

test("high detail turns the handle of a chisel and bevels the sides of its blade", () => {
  const sizes = REFERENCE.chisel;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeWoodworkingTool.create({ kind: "chisel", ...sizes, ...options }),
    ["handle", "ferrule", "neck", "blade"],
    0.2 * sizes.handleDiameter,
  );
  const handle = points("handle");
  assert.ok(Math.abs(reach(level(handle, 0.1 * sizes.handleLength), "x") - sizes.handleDiameter) <= 1e-9);
  assert.ok(Math.abs(reach(level(handle, 0.55 * sizes.handleLength), "x") - sizes.waistDiameter) <= 1e-9);
  const blade = points("blade");
  const start = sizes.handleLength + sizes.neckLength;
  const face = level(blade, start + sizes.bladeLength - sizes.bevelLength)
    .filter(({ z }) => Math.abs(z - 0.5 * sizes.bladeThickness) <= 1e-9);
  assert.ok(Math.abs(reach(face, "x") - 0.66 * sizes.bladeWidth) <= 1e-9);
  assert.ok(Math.abs(reach(level(blade, start + sizes.bladeLength), "z") - 0.04 * sizes.bladeThickness) <= 1e-9);
});

for (const share of [0.7, 1.6])
  test(`high detail crowns a sanding block ${share} times as long`, () => {
    const { blockLength, blockWidth, blockHeight, sheetThickness, topInset } = REFERENCE.sandingBlock;
    const block = assertDetailNear(
      (options) => AutoMovieArchetypeWoodworkingTool.create({
        kind: "sandingBlock", ...REFERENCE.sandingBlock, blockLength: share * blockLength, ...options,
      }),
      ["block"],
      0.35 * blockHeight,
    )("block");
    assert.ok(Math.abs(reach(block, "x") - blockWidth) <= 1e-9);
    assert.ok(Math.abs(reach(level(block, sheetThickness + blockHeight), "x") - blockWidth + 5.2 * topInset) <= 1e-9);
  });

test("high detail breaks the outer edges of a measuring tape's case", () => {
  const { caseWidth, caseHeight, caseWall } = REFERENCE.measuringTape;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeWoodworkingTool.create({ kind: "measuringTape", ...REFERENCE.measuringTape, ...options }),
    ["caseLeft", "caseRight"],
    0.8 * caseWall,
  );
  for (const [part, side] of [["caseLeft", 1], ["caseRight", -1]] as const) {
    const cheek = points(part);
    const outer = cheek.filter(({ x }) => Math.abs(side * x - 0.5 * caseWidth) <= 1e-9);
    assert.ok(Math.abs(reach(outer, "y") - caseHeight + caseWall) <= 1e-9);
    // The badge stands a sixth of the wall over the face.
    assert.ok(Math.abs(Math.max(...cheek.map(({ x }) => side * x)) - 0.5 * caseWidth - 0.15 * caseWall) <= 1e-9);
  }
});
