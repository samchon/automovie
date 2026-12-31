import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeMedal } from "./AutoMovieArchetypeMedal";

test("hangs a medal along -Y from its ribbon top at published size and mass", () => {
  // A 16.25 inch ribbon and the midpoints of the 76.2–85 mm and 450–556 g bands.
  const [ribbon, diameter, mass] = [0.41275, 0.0806, 0.503] as const;
  const part = AutoMovieArchetypeMedal.part();
  assertObjectPart(part, {
    kg: mass,
    foot: -(ribbon + diameter),
    size: [undefined, ribbon + diameter, undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "nape", "seam", "wear"]);
  return readObjects({ medal: part }, ({ site }) => {
    assertTriple(site("medal", "wear").out, [0, 0, -1], "wear out");
    assertTriple(site("medal", "seam").at, [0, -ribbon, 0], "seam");
    assertTriple(site("medal", "nape").out, [0, -1, 0], "nape out");
  });
});

test("supports yielding ribbon sheet", () => {
  // A 16.25 inch ribbon and the midpoints of the 76.2–85 mm and 450–556 g bands.
  const [ribbon, diameter, mass] = [0.41275, 0.0806, 0.503] as const;
  const part = AutoMovieArchetypeMedal.part({
    sheet: { fabric: { bending: 1e-4 }, source: "polyester ribbon" },
  });
  assertObjectPart(part, { kg: mass, foot: -(ribbon + diameter), tolerance: 2e-3 });
  assert.ok("ribbon" in part.uses);
});

test("leaves the pinch above the disc and the ribbon opening behind the nape", () => {
  const dimensions = {
    ribbon: 0.36, diameter: 0.08, ribbonThickness: 0.0015, slack: 0.004,
    thickness: 0.006, holdHeight: 0.045,
  };
  readObjects({
    narrow: AutoMovieArchetypeMedal.part({ ...dimensions, ribbonWidth: 0.025 }),
    wide: AutoMovieArchetypeMedal.part({ ...dimensions, ribbonWidth: 0.04 }),
  }, ({ site, weigh }) => {
    assertTriple(site("narrow", "nape").at, [0, -0.0015, 0], "nape");
    assertTriple(site("narrow", "wear").at, [0, -0.4, -0.003], "disc");
    assertTriple(site("wide", "grip").at, [0, -0.315, 0], "pinch");
    assert.ok(weigh("wide").mass > weigh("narrow").mass);
  });
});
