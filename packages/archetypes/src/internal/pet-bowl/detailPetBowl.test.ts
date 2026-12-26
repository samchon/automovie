import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";
import { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

const { REFERENCE } = AutoMovieArchetypePetBowl;
const reach = (points: readonly IAutoMovieVector3[], axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));

for (const share of [0.8, 1.2])
  test(`high detail curves the wall of a floor bowl ${share} times as high`, () => {
    const height = share * REFERENCE.bowl.height;
    const wall = assertDetailNear(
      (options) => AutoMovieArchetypePetBowl.create({ kind: "bowl", ...REFERENCE.bowl, height, ...options }),
      ["floor", "wall"],
      0.012,
    )("wall");
    // The wall stands on the floor, which lies over the foot, and ends under the rim.
    const { footHeight, floorThickness, wallThickness } = REFERENCE.bowl;
    assert.ok(Math.abs(reach(wall, "y") - (height - footHeight - floorThickness - wallThickness)) <= 1e-9);
    assert.ok(Math.abs(reach(wall, "x") - REFERENCE.bowl.baseDiameter) <= 1e-9);
  });

test("high detail dishes the handle of a scoop where the thumb lies", () => {
  const { handleLength, handleWidth, wallThickness } = REFERENCE.foodScoop;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypePetBowl.create({ kind: "foodScoop", ...REFERENCE.foodScoop, ...options }),
    ["floor", "wall", "handle"],
    0.6 * wallThickness + 0.5 * REFERENCE.foodScoop.handleThickness,
  );
  assert.ok(Math.abs(reach(points("handle"), "z") - handleLength) <= 1e-9);
  assert.ok(Math.abs(reach(points("handle"), "x") - handleWidth) <= 1e-9);
});

test("a bag of food is the same in high detail", () => {
  const params = { kind: "foodBag", ...REFERENCE.foodBag } as const;
  assert.equal(AutoMovieArchetypePetBowl.create({ ...params, detail: "high" }).drawings, undefined);
});

for (const diameter of [0.24, 0.32])
  test(`high detail rolls the rim of a pan ${diameter} m wide and stands it on a ring`, () => {
    const { wallThickness } = AutoMovieArchetypeFryingPan.REFERENCE;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeFryingPan.create({
        ...AutoMovieArchetypeFryingPan.REFERENCE, diameter, floorDiameter: 0.79 * diameter, ...options,
      }),
      ["floor", "wall"],
      0.008,
    );
    const middle = points("floor").filter(({ x, z }) => Math.hypot(x, z) < 0.3 * diameter);
    assert.ok(middle.length > 0 && middle.every(({ y }) => y > 0.2 * wallThickness));
  });
