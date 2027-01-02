import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePetBowl } from "./AutoMovieArchetypePetBowl";

test("stands a bowl, scoop and food bag on the origin", () => {
  assertObjectPart(AutoMovieArchetypePetBowl.part(), { kg: 0.45, size: [0.24, 0.075, 0.24], tolerance: 1e-4 });
  assertObjectPart(AutoMovieArchetypePetBowl.part({ kind: "foodScoop" }), { kg: 0.06, size: [0.11, 0.072, 0.22], tolerance: 1e-3 });
  assertObjectPart(AutoMovieArchetypePetBowl.part({ kind: "foodBag" }), { kg: 0.05, size: [0.17, 0.28, 0.075] });
});

test("exposes bowl, scoop and bag sites", () =>
  readObjects(
    {
      bowl: AutoMovieArchetypePetBowl.part(),
      scoop: AutoMovieArchetypePetBowl.part({ kind: "foodScoop" }),
      bag: AutoMovieArchetypePetBowl.part({ kind: "foodBag" }),
    },
    ({ site }) => {
      assertTriple(site("bowl", "rimGrip").at, [0, 0.075, 0], "rim");
      assertTriple(site("scoop", "grip").at, [0, 0.066, 0.11], "handle");
      assertTriple(site("scoop", "cup").at, [0, 0.004, 0], "cup floor");
      assertTriple(site("bag", "foodTop").at, [0, 0.161, 0], "food level");
      assertTriple(site("bag", "mouth").at, [0, 0.28, 0.0375], "front edge");
    },
  ));

test("carries measured squeezes and adds filled food mass in the bag", () => {
  const squeeze = {
    type: "squeeze" as const, area: 0.0002, greatest: 0.002, source: "indentation test",
    readings: [{ load: 2, depth: 0.0005 }, { load: 5, depth: 0.001 }],
  };
  const filled = AutoMovieArchetypePetBowl.part({ kind: "foodBag", filled: 0.4, squeeze });
  assert.deepEqual(Object.values(partYields(filled)), [squeeze]);
  readObjects({ filled }, ({ weigh }) => {
    const foodKg = 0.168 * 0.073 * (0.4 * 0.279) * 400;
    const mass = weigh("filled").mass;
    if (Math.abs(mass - (0.05 + foodKg)) > 1e-6) throw new Error(`bag mass ${mass}`);
  });
});

test("accepts fill height and constrains food below the open top", () => {
  const overfilled = AutoMovieArchetypePetBowl.part({ kind: "foodBag", fill: 0.3 });
  assert.ok(overfilled.draw?.constraints && overfilled.draw.constraints.length === 1);
  assert.equal(overfilled.draw.constraints[0]?.reason, "The food lies below the open top.");
});
