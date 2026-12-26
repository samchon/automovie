import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

const { REFERENCE } = AutoMovieArchetypeMakeupItem;
const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));

test("high detail crimps the ferrule of a makeup brush", () => {
  const { ferruleDiameter } = REFERENCE.makeupBrush;
  const ferrule = assertDetailNear(
    (options) => AutoMovieArchetypeMakeupItem.create({ kind: "makeupBrush", ...REFERENCE.makeupBrush, ...options }),
    ["ferrule"],
    0.08 * ferruleDiameter,
  )("ferrule");
  assert.ok(Math.abs(reach(ferrule, "x") - ferruleDiameter) <= 1e-9);
});

for (const capDiameter of [0.014, 0.018])
  test(`high detail threads the neck of a mascara tube for a cap ${capDiameter} m wide`, () => {
    const { wallThickness } = REFERENCE.mascaraTube;
    const neck = assertDetailNear(
      (options) => AutoMovieArchetypeMakeupItem.create({ kind: "mascaraTube", ...REFERENCE.mascaraTube, capDiameter, ...options }),
      ["neck"],
      0.5 * wallThickness,
    )("neck");
    const outer = 0.5 * capDiameter - wallThickness;
    assert.ok(Math.abs(reach(neck, "x") - 2 * outer) <= 1e-9);
    // Two turns stand out of the neck, on four levels.
    const crests = new Set(neck.filter(({ x, z }) => Math.abs(Math.hypot(x, z) - outer) <= 1e-9).map(({ y }) => y.toFixed(7)));
    assert.equal(crests.size, 4);
  });

for (const thickness of [0.012, 0.0228])
  test(`high detail swells the lid of a compact ${thickness} m thick and grooves its seam`, () => {
    const { diameter } = REFERENCE.compactMirror;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeMakeupItem.create({ kind: "compactMirror", ...REFERENCE.compactMirror, thickness, ...options }),
      ["baseFloor", "baseRim", "lidRim", "lidCover", "pan", "hingeLeft", "hingeRight", "hingeLid", "tab"],
      0.06 * diameter,
      [{ lid: [90] }],
    );
    const top = points("lidCover").filter(({ y }) => Math.abs(y - thickness) <= 1e-9);
    assert.ok(Math.abs(reach(top, "x") - 0.7 * diameter) <= 1e-9);
    // Both halves stand in from the outline where they meet.
    for (const name of ["baseRim", "lidRim"]) {
      const seam = points(name).filter(({ y }) => Math.abs(y - 0.5 * thickness) <= 1e-9);
      assert.ok(reach(seam, "x") < diameter - 1e-6);
    }
  });

test("high detail twists whorls of hairs round a bare wand and lets a ring in its cap", () => {
  const { brushDiameter } = REFERENCE.mascaraWand;
  const create = (options: { detail?: "low" | "high" }) =>
    AutoMovieArchetypeMakeupItem.create({ kind: "mascaraWand", ...REFERENCE.mascaraWand, ...options });
  const brush = assertDetailNear(create, ["cap", "brush"], 0.3 * brushDiameter)("brush");
  assert.ok(Math.abs(reach(brush, "x") - brushDiameter) <= 1e-9);
  const painted = AutoMovieArchetypeMakeupItem.create({
    kind: "mascaraWand", ...REFERENCE.mascaraWand, mascara: { r: 0, g: 0, b: 0 }, detail: "high",
  });
  assert.deepEqual(painted.drawings!.map(({ part }) => part), ["cap"]);
});
