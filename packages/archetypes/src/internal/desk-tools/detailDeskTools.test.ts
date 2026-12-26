import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

const { REFERENCE } = AutoMovieArchetypeDeskTools;
const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));
const top = (points: Points): Points => {
  const highest = Math.max(...points.map(({ y }) => y));
  return points.filter(({ y }) => y >= highest - 1e-9);
};

for (const width of [0.03, 0.055])
  test(`high detail arches the cap of a stapler ${width} m wide`, () => {
    const { length } = REFERENCE.stapler;
    const cap = assertDetailNear(
      (options) => AutoMovieArchetypeDeskTools.create({ kind: "stapler", ...REFERENCE.stapler, width, ...options }),
      ["base", "cap", "pedestal", "anvil", "staples"],
      0.3 * width,
      [{ capLift: [60] }],
    )("cap");
    assert.ok(Math.abs(reach(cap, "z") - length) <= 1e-9);
    assert.ok(Math.abs(reach(cap, "x") - width) <= 1e-9);
    assert.ok(Math.abs(reach(top(cap), "x") - 0.54 * width) <= 1e-9);
  });

test("high detail turns the handle of a stamp and routs its mount", () => {
  const { handleDiameter, faceWidth, baseHeight } = REFERENCE.rubberStamp;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeDeskTools.create({ kind: "rubberStamp", ...REFERENCE.rubberStamp, ...options }),
    ["mount", "handle"],
    0.3 * baseHeight,
  );
  assert.ok(Math.abs(reach(points("handle"), "x") - handleDiameter) <= 1e-9);
  // The upper edge stands in by 0.24 of the mount's height on both sides.
  assert.ok(Math.abs(reach(top(points("mount")), "x") - faceWidth + 0.48 * 0.85 * baseHeight) <= 1e-9);
});

test("high detail rounds an ink pad's case and the corners of a folder", () => {
  const pad = assertDetailNear(
    (options) => AutoMovieArchetypeDeskTools.create({ kind: "inkPad", ...REFERENCE.inkPad, ...options }),
    ["trayFloor", "lidTop", "pad"],
    REFERENCE.inkPad.lidHeight,
    [{ lid: [90] }],
  );
  assert.ok(reach(top(pad("lidTop")), "x") < REFERENCE.inkPad.width);
  const { width, depth, tabWidth } = REFERENCE.fileFolder;
  const folder = assertDetailNear(
    (options) => AutoMovieArchetypeDeskTools.create({ kind: "fileFolder", ...REFERENCE.fileFolder, ...options }),
    ["backCover", "frontCover", "tab"],
    tabWidth,
  );
  const fore = folder("frontCover").filter(({ x }) => x >= 0.5 * width - 1e-9);
  assert.ok(Math.abs(reach(fore, "z") - (1 - 0.065) * depth) <= 1e-9);
});
