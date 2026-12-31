import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFoodPortion } from "./AutoMovieArchetypeFoodPortion";

test.each([
  ["steak", 0.2, [0.12, 0.02, 0.08]],
  ["piece", 0.012, [0.025, 0.02, 0.025]],
  ["morsel", 0.01, [0.025, 0.02, 0.025]],
] as const)("places a %s on the origin at its size and mass", (kind, kg, size) =>
  assertObjectPart(AutoMovieArchetypeFoodPortion.part({ kind }), { kg, size }),
);

test("picks an authored portion from above and preserves its rest face", () =>
  readObjects(
    { slice: AutoMovieArchetypeFoodPortion.part({ width: 0.1, height: 0.01, depth: 0.05 }) },
    ({ site, weigh }) => {
      assertTriple(site("slice", "pick").at, [0, 0.01, 0], "pick");
      assertTriple(site("slice", "top").at, [0, 0.01, 0], "top");
      assertTriple(site("slice", "rest").out, [0, -1, 0], "on the plate");
      assert.ok(Math.abs(weigh("slice").mass - 0.05) <= 1e-9);
    },
  ));

test("carries authored squeeze on the portion and leaves omitted yield empty", () => {
  const squeeze = {
    type: "squeeze",
    area: 0.0002,
    greatest: 0.002,
    source: "indentation test",
    readings: [{ load: 2, depth: 0.0005 }, { load: 5, depth: 0.001 }],
  } as const;
  for (const kind of ["steak", "piece", "morsel"] as const) {
    assert.deepEqual(
      Object.values(partYields(AutoMovieArchetypeFoodPortion.part({ kind, squeeze }))),
      [squeeze],
    );
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeFoodPortion.part())), []);
  assert.throws(
    () => readObjects({ bad: AutoMovieArchetypeFoodPortion.part({ width: 0 }) }, ({ weigh }) => weigh("bad")),
    /positive width/,
  );
});
