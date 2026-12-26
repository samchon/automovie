import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

const { REFERENCE } = AutoMovieArchetypeBarHospitality;
const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));

for (const wallThickness of [0.0008, 0.002])
  test(`high detail rolls the mouth of a shaker ${wallThickness} m thick and domes its shoulder`, () => {
    const { tinDiameter, tinHeight, shoulderHeight } = REFERENCE.cocktailShaker;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeBarHospitality.create({
        kind: "cocktailShaker", ...REFERENCE.cocktailShaker, wallThickness, ...options,
      }),
      ["tin", "strainer", "neck"],
      0.05 * tinDiameter,
    );
    assert.ok(Math.abs(reach(points("tin"), "x") - tinDiameter - 1.2 * wallThickness) <= 1e-9);
    // A fifth of the way up its rise the shoulder is still nearly as wide as the tin.
    const low = points("strainer").filter(({ y }) => y > tinHeight + 1e-6 && y < tinHeight + 0.2 * shoulderHeight);
    assert.ok(reach(low, "x") > 0.97 * tinDiameter);
  });

test("high detail turns in the crown of a shaker's cap", () => {
  const { capHeight, neckDiameter } = REFERENCE.shakerCap;
  const wall = assertDetailNear(
    (options) => AutoMovieArchetypeBarHospitality.create({ kind: "shakerCap", ...REFERENCE.shakerCap, ...options }),
    ["wall"],
    0.1 * neckDiameter,
  )("wall");
  assert.ok(reach(wall.filter(({ y }) => y < 0.7 * capHeight), "x") > neckDiameter);
  assert.ok(reach(wall.filter(({ y }) => y > 0.98 * capHeight), "x") < 0.85 * neckDiameter);
});

test("high detail turns the knob of a tamper, and an author's own knob stays as it is", () => {
  const { tamperDiameter, tamperHeight } = REFERENCE.tamper;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeBarHospitality.create({ kind: "tamper", ...REFERENCE.tamper, ...options }),
    ["tamperFace", "tamperKnob"],
    0.15 * tamperDiameter,
  );
  assert.ok(Math.abs(reach(points("tamperKnob"), "x") - 0.6 * tamperDiameter) <= 1e-9);
  assert.ok(Math.abs(reach(points("tamperKnob"), "y") - 0.75 * tamperHeight) <= 1e-9);
  const own = AutoMovieArchetypeBarHospitality.create({
    kind: "tamper", ...REFERENCE.tamper, build: { tamperKnob: [[0, 0.4], [1, 0.4]] }, detail: "high",
  });
  assert.deepEqual(own.drawings!.map(({ part }) => part), ["tamperFace"]);
});

test("high detail works the edges of a machine and hollows its spouts", () => {
  const { height, headHeight, handleDiameter } = REFERENCE.espressoMachine;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeBarHospitality.create({ kind: "espressoMachine", ...REFERENCE.espressoMachine, ...options }),
    [
      "plinth", "column", "head", "tray", "group", "spoutLeft", "spoutRight", "portafilterHandle", "brewButton",
      "tamperFace", "tamperKnob",
    ],
    0.1 * headHeight,
    [{ portafilter: [45] }, { brewButton: [REFERENCE.espressoMachine.buttonTravel] }],
  );
  const top = points("head").filter(({ y }) => Math.abs(y - height) <= 1e-9);
  assert.ok(Math.abs(reach(points("head"), "x") - reach(top, "x") - 0.28 * headHeight) <= 1e-9);
  assert.ok(Math.abs(reach(points("portafilterHandle"), "x") - handleDiameter) <= 1e-9);
  const spout = points("spoutLeft");
  const mouth = Math.min(...spout.map(({ y }) => y));
  const middle = (axis: "x" | "z"): number =>
    0.5 * (Math.max(...spout.map((point) => point[axis])) + Math.min(...spout.map((point) => point[axis])));
  const [x, z] = [middle("x"), middle("z")];
  // Nothing but the lip reaches down to the mouth.
  const lip = spout.filter(({ y }) => y <= mouth + 1e-9).map((point) => Math.hypot(point.x - x, point.z - z));
  assert.ok(Math.min(...lip) >= 0.36 * reach(spout, "x"));
});
