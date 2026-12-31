import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFoodPortion } from "./AutoMovieArchetypeFoodPortion";

test.each([
  ["steak", 0.2, [0.12, 0.02, 0.08]],
  ["piece", 0.012, [0.025, 0.02, 0.025]],
  ["morsel", 0.01, [0.025, 0.02, 0.025]],
] as const)("lays a %s on the origin at its size and mass", (kind, kg, size) =>
  assertObjectPart(AutoMovieArchetypeFoodPortion.part({ kind }), { kg, size }),
);

test("picks an author's own portion from above and weighs it as water", () =>
  readObjects(
    { slice: AutoMovieArchetypeFoodPortion.part({ width: 0.1, height: 0.01, depth: 0.05 }) },
    ({ site, weigh }) => {
      assertTriple(site("slice", "pick").at, [0, 0.01, 0], "pick");
      assertTriple(site("slice", "rest").out, [0, -1, 0], "on the plate");
      assert.ok(Math.abs(weigh("slice").mass - 0.05) <= 1e-9);
    },
  ));

test("binds measured squeeze to portion in FoodPortion", () => {
  const squeeze = {
    type: "squeeze", area: 0.0002, greatest: 0.002, source: "indentation test",
    readings: [{ load: 2, depth: 0.0005 }, { load: 5, depth: 0.001 }],
  } as const;
  const part = AutoMovieArchetypeFoodPortion.part({ squeeze });
  for (const kind of ["steak", "piece", "morsel"] as const) {
    const food = AutoMovieArchetypeFoodPortion.part({ kind, squeeze });
    assert.deepEqual(Object.values(partYields(food)), [squeeze]);
    readObjects({ food }, ({ site }) => {
      assertTriple(site("food", "pick").at, [0, 0.02, 0], kind);
      assertTriple(site("food", "rest").out, [0, -1, 0], kind);
    });
  }
  const measured = Object.entries(partYields(part));
  assert.equal(measured.length, 1);
  for (const [name, value] of measured) {
    assert.match(name, /portion/);
    assert.deepEqual(value, squeeze);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeFoodPortion.part())), []);
});
