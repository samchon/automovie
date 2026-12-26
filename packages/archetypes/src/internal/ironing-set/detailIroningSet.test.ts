import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

const { REFERENCE } = AutoMovieArchetypeIroningSet;
const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));
const level = (points: Points, pick: typeof Math.max): Points => {
  const y = pick(...points.map((point) => point.y));
  return points.filter((point) => Math.abs(point.y - y) <= 1e-9);
};

for (const share of [0.8, 1.2])
  test(`high detail bores the vents of an iron ${share} times as long and arches its tank`, () => {
    const soleLength = share * REFERENCE.clothesIron.soleLength;
    const { soleWidth, bodyHeight } = REFERENCE.clothesIron;
    // The button keeps its place on a handle that is shorter with the sole.
    const buttonDiameter = share * REFERENCE.clothesIron.buttonDiameter;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeIroningSet.create({
        kind: "clothesIron", ...REFERENCE.clothesIron, soleLength, buttonDiameter, ...options,
      }),
      ["soleplate", "body", "dialKnob", "dialMark", "button"],
      0.12 * soleWidth,
      [{ dial: [90] }],
    );
    const sole = points("soleplate");
    assert.ok(Math.abs(reach(sole, "x") - soleWidth) <= 1e-9 && Math.abs(reach(sole, "z") - soleLength) <= 1e-9);
    // Each vent leaves points of its own rim on the face, within the outline of the sole.
    const vents = level(sole, Math.min).filter(({ x, z }) =>
      Math.abs(Math.hypot(x - 0.31 * soleWidth, z + 0.38 * soleLength) - 0.01 * soleLength) <= 1e-6);
    assert.ok(vents.length >= 4);
    const body = points("body");
    assert.ok(Math.abs(reach(body, "y") - bodyHeight) <= 1e-9);
    // Three fifths of the way from the waist to the top, the tank keeps more than the straight side would.
    assert.ok(Math.abs(reach(level(body, Math.max), "x") - 0.62 * soleWidth) <= 1e-9);
  });

test("high detail pads the top of a board, rims its rest and caps its feet", () => {
  const { boardLength, boardWidth, restLength, legDiameter } = REFERENCE.ironingBoard;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeIroningSet.create({ kind: "ironingBoard", ...REFERENCE.ironingBoard, ...options }),
    ["top", "restPlate", "outerFoot", "innerFoot", "crossPin"],
    0.12 * boardWidth,
    [{ boardHeight: [0.3] }],
  );
  const top = points("top");
  assert.ok(Math.abs(reach(top, "z") - boardLength) <= 1e-9 && reach(level(top, Math.max), "z") < boardLength);
  assert.ok(Math.abs(reach(points("restPlate"), "z") - restLength) <= 1e-9);
  // The tube between the two caps is thinner than they are.
  const middle = points("innerFoot").filter(({ x }) => Math.abs(x) < 0.41 * boardWidth);
  assert.ok(middle.length === 0 || reach(middle, "y") < 0.95 * legDiameter);
});
