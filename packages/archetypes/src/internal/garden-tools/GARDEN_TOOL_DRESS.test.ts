import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

const { REFERENCE } = AutoMovieArchetypeGardenTool;
const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));

test("high detail turns the handle of a trowel round between its butt and its collar", () => {
  const { handleDiameter, handleLength } = REFERENCE.handTrowel;
  const handle = assertDetailNear(
    (options) => AutoMovieArchetypeGardenTool.create({ kind: "handTrowel", ...REFERENCE.handTrowel, ...options }),
    ["handle"],
    0.5 * handleDiameter,
  )("handle");
  const groove = handle.filter(({ z }) => z > 0.885 * handleLength && z < 0.915 * handleLength);
  assert.ok(Math.abs(reach(handle, "z") - handleLength) <= 1e-9);
  // The collar at the neck stands over the groove behind it, 0.86 of its size.
  assert.ok(Math.abs(reach(groove, "x") - 0.86 * 0.85 * handleDiameter) <= 1e-9);
});

for (const share of [0.7, 1.3])
  test(`high detail grinds both blades of shears ${share} times as wide on their outer sides`, () => {
    const { bladeThickness, bladeWidth, handleWidth } = REFERENCE.pruningShears;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeGardenTool.create({
        kind: "pruningShears", ...REFERENCE.pruningShears, bladeWidth: share * bladeWidth, ...options,
      }),
      ["lowerBlade", "upperBlade", "lowerGrip", "upperGrip", "bolt", "nut"],
      0.3 * handleWidth,
    );
    const upper = points("upperBlade");
    const [inner, outer] = [Math.min, Math.max].map((pick) => {
      const level = pick(...upper.map(({ y }) => y));
      return Math.max(...upper.filter(({ y }) => Math.abs(y - level) <= 1e-9).map(({ z }) => z));
    });
    // Both sides of the edge draw in by half the thickness, so their meeting point draws in by more.
    assert.ok(inner! - outer! >= 0.5 * bladeThickness - 1e-9);
    // A nut has flats, so it is narrower across them than from corner to corner.
    const nut = points("nut");
    const across = [reach(nut, "x"), reach(nut, "z")].sort((a, b) => a - b);
    assert.ok(Math.abs(across[0]! / across[1]! - 0.866) <= 1e-9);
  });

test("high detail ribs the leaves of a seedling and rolls the rim of its pot", () => {
  const { potTopDiameter, leafWidth } = REFERENCE.seedling;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeGardenTool.create({ kind: "seedling", ...REFERENCE.seedling, ...options }),
    ["rim", "leaf-0", "leaf-1"],
    0.1 * leafWidth,
  );
  const rim = points("rim");
  assert.ok(Math.abs(reach(rim, "x") - potTopDiameter) <= 1e-9);
  const top = Math.max(...rim.map(({ y }) => y));
  assert.ok(reach(rim.filter(({ y }) => y >= top - 1e-9), "x") < potTopDiameter);
  assert.ok(points("leaf-0").length && points("leaf-1").length);
});
