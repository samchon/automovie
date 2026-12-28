import assert from "node:assert/strict";
import { test } from "vitest";

import { publishedSize } from "../../../internal/authored-measures/publishedSize";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeMedal as Medal } from "./AutoMovieArchetypeMedal";

test("hangs a medal along -Y from its ribbon top at published size and mass", () => {
  const ribbon = publishedSize(Medal.BANDS.ribbon);
  const diameter = publishedSize(Medal.BANDS.diameter);
  const mass = publishedSize(Medal.BANDS.mass);
  const part = Medal.part();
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
  const ribbon = publishedSize(Medal.BANDS.ribbon);
  const diameter = publishedSize(Medal.BANDS.diameter);
  const mass = publishedSize(Medal.BANDS.mass);
  const part = Medal.part({
    sheet: { fabric: { bending: 1e-4 }, source: "polyester ribbon" },
  });
  assertObjectPart(part, { kg: mass, foot: -(ribbon + diameter), tolerance: 2e-3 });
  assert.ok("ribbon" in part.uses);
});
