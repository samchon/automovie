import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

const { REFERENCE } = AutoMovieArchetypeKitchenUtensil;
const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));
/** The points at a share of a part's length along an axis. */
const at = (points: Points, axis: "x" | "z", share: number): Points => {
  const first = Math.min(...points.map((point) => point[axis]));
  const place = first + share * reach(points, axis);
  return points.filter((point) => Math.abs(point[axis] - place) <= 1e-9);
};

for (const share of [0.8, 1.25])
  test(`high detail shapes a peeler's handle ${share} times as long`, () => {
    const { handleDiameter, handleLength } = REFERENCE.peeler;
    const handle = assertDetailNear(
      (options) => AutoMovieArchetypeKitchenUtensil.create({
        kind: "peeler", ...REFERENCE.peeler, handleLength: share * handleLength, ...options,
      }),
      ["handle"],
      0.4 * handleDiameter,
    )("handle");
    assert.ok(Math.abs(reach(at(handle, "z", 0.2), "x") - handleDiameter) <= 1e-9);
    // Flat on both sides where the thumb and a finger press.
    assert.ok(Math.abs(reach(at(handle, "z", 0.84), "x") - 0.7 * handleDiameter) <= 1e-9);
  });

test("high detail folds the edges of a grater's sheets", () => {
  const { height, wallThickness } = REFERENCE.grater;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeKitchenUtensil.create({ kind: "grater", ...REFERENCE.grater, ...options }),
    ["back", "sideLeft", "sideRight"],
    2 * wallThickness,
  );
  assert.ok(Math.abs(reach(points("sideLeft"), "x") - 2.6 * wallThickness) <= 1e-9);
  assert.ok(Math.abs(reach(points("back"), "z") - 2.6 * wallThickness) <= 1e-9);
  const plain = points("back").filter(({ y }) => y > 0.06 * height && y < 0.94 * height);
  assert.ok(plain.length === 0 || reach(plain, "z") <= wallThickness + 1e-9);
});

test("high detail turns a neck for two fingers behind a pin's barrel", () => {
  const { handleDiameter } = REFERENCE.rollingPin;
  const grip = assertDetailNear(
    (options) => AutoMovieArchetypeKitchenUtensil.create({ kind: "rollingPin", ...REFERENCE.rollingPin, ...options }),
    ["barrel", "leftGrip", "rightGrip"],
    0.4 * handleDiameter,
  )("leftGrip");
  assert.ok(Math.abs(reach(at(grip, "x", 0.1), "y") - 0.62 * handleDiameter) <= 1e-9);
  assert.ok(Math.abs(reach(grip, "y") - handleDiameter) <= 1e-9);
});

test("a pin whose handles its author turns keeps their outline in high detail", () => {
  assertDetailNear(
    (options) => AutoMovieArchetypeKitchenUtensil.create({
      kind: "rollingPin", ...REFERENCE.rollingPin, handle: [{ at: 0, radius: 1 }, { at: 1, radius: 0.5 }], ...options,
    }),
    ["barrel"],
    0.02 * REFERENCE.rollingPin.barrelDiameter,
  );
});

test("high detail narrows the handles of a spatula and a whisk behind their heads", () => {
  const spatula = assertDetailNear(
    (options) => AutoMovieArchetypeKitchenUtensil.create({ kind: "spatula", ...REFERENCE.spatula, ...options }),
    ["handle"],
    0.4 * REFERENCE.spatula.handleThickness,
  )("handle");
  assert.ok(Math.abs(reach(at(spatula, "z", 0.8), "x") - 0.84 * REFERENCE.spatula.handleWidth) <= 1e-9);
  const { handleDiameter } = REFERENCE.whisk;
  const whisk = assertDetailNear(
    (options) => AutoMovieArchetypeKitchenUtensil.create({ kind: "whisk", ...REFERENCE.whisk, ...options }),
    ["handle"],
    0.4 * handleDiameter,
  )("handle");
  // The axis rises toward the loops, so the slimmest ring lies between two heights and not at one.
  const start = Math.min(...whisk.map(({ z }) => z));
  const slim = whisk.filter(({ z }) => Math.abs((z - start) / reach(whisk, "z") - 0.62) <= 0.06);
  assert.ok(Math.abs(reach(slim, "x") - 0.84 * handleDiameter) <= 1e-9);
});

test("high detail scallops the tips of tongs into three lobes", () => {
  const { armWidth } = REFERENCE.tongs;
  const tip = assertDetailNear(
    (options) => AutoMovieArchetypeKitchenUtensil.create({ kind: "tongs", ...REFERENCE.tongs, ...options }),
    ["tipLeft", "tipRight"],
    0.15 * armWidth,
  )("tipLeft");
  // Each of the three lobes reaches to the end of the tip.
  const lobes = new Set(at(tip, "z", 1).map(({ y }) => Math.round((y / armWidth - 0.5) / 0.29)));
  assert.deepEqual([...lobes].sort((a, b) => a - b), [-1, 0, 1]);
});
