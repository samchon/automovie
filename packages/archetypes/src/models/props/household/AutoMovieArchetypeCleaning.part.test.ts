import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCleaning } from "./AutoMovieArchetypeCleaning";

const INCH: number = 0.0254;

test.each([
  ["cloth", 0.019, [0.16, 0.012, 0.16]],
  ["sponge", 0.012, [2.6 * INCH, 0.65 * INCH, 4.4 * INCH]],
] as const)("lays a %s on the origin at its size and mass", (kind, kg, size) =>
  assertObjectPart(AutoMovieArchetypeCleaning.part({ kind }), { kg, size }),
);

test("wipes with the underside of a sponge under the hand", () =>
  readObjects(
    { own: AutoMovieArchetypeCleaning.part({ kind: "sponge", width: 0.1, length: 0.2, thickness: 0.05 }) },
    ({ site, weigh }) => {
      assertTriple(site("own", "face").at, [0, 0, 0], "wiping face");
      assertTriple(site("own", "face").out, [0, -1, 0], "down");
      assertTriple(site("own", "grip").at, [0, 0.05, 0], "hand");
      // Foam of 30 kg/m3.
      assert.ok(Math.abs(weigh("own").mass - 0.03) <= 1e-9);
    },
  ));

test("binds measured sheet to body in Cleaning", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "sheet test" };
  const part = AutoMovieArchetypeCleaning.part({ sheet });
  const measured = Object.entries(partYields(part));
  assert.equal(measured.length, 1);
  for (const [name, value] of measured) {
    assert.match(name, /body/);
    assert.equal(value.type, "sheet");
    assert.equal(value.along, "z");
    assert.deepEqual(value.fabric, sheet.fabric);
    assert.equal(value.source, sheet.source);
    assert.equal(new Set(value.held).size, 1);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeCleaning.part())), []);
  const squeeze = {
    type: "squeeze", area: 0.0002, greatest: 0.002, source: "indentation test",
    readings: [{ load: 2, depth: 0.0005 }, { load: 5, depth: 0.001 }],
  } as const;
  assert.deepEqual(Object.values(partYields(AutoMovieArchetypeCleaning.part({ kind: "sponge", squeeze }))), [squeeze]);
  const size = { kind: "sponge", width: 0.1, length: 0.2, thickness: 0.04 } as const;
  readObjects({ rigid: AutoMovieArchetypeCleaning.part(size), soft: AutoMovieArchetypeCleaning.part({ ...size, squeeze }) }, ({ site }) => {
    for (const id of ["rigid", "soft"]) {
      assertTriple(site(id, "face").at, [0, 0, 0], "underside");
      assertTriple(site(id, "face").out, [0, -1, 0], "normal");
      assertTriple(site(id, "grip").at, [0, 0.04, 0], "grip");
    }
  });
});
