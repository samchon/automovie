import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCleaning } from "./AutoMovieArchetypeCleaning";

const INCH = 0.0254;

test("defaults place the cloth and sponge on the origin", () => {
  assertObjectPart(AutoMovieArchetypeCleaning.part(), {
    kg: 0.019,
    size: [0.16, 0.012, 0.16],
  });
  assertObjectPart(AutoMovieArchetypeCleaning.part({ kind: "sponge" }), {
    kg: 0.012,
    size: [2.6 * INCH, 0.65 * INCH, 4.4 * INCH],
  });
});

test("authored sponge dimensions preserve the grip and wiping face", () =>
  readObjects(
    { own: AutoMovieArchetypeCleaning.part({ kind: "sponge", width: 0.1, length: 0.2, thickness: 0.05, kg: 0.03 }) },
    ({ site, weigh }) => {
      assertTriple(site("own", "face").at, [0, 0, 0], "wiping face");
      assertTriple(site("own", "face").out, [0, -1, 0], "down");
      assertTriple(site("own", "grip").at, [0, 0.05, 0], "hand");
      assert.ok(Math.abs(weigh("own").mass - 0.03) <= 1e-9);
    },
  ));

test("authoring selects measured mass and carries selected yields unchanged", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "sheet test" };
  const measured = Object.values(partYields(AutoMovieArchetypeCleaning.part({ sheet })));
  assert.equal(measured.length, 1);
  assert.equal(measured[0]?.type, "sheet");
  assert.equal(measured[0]?.along, "z");
  assert.deepEqual(measured[0]?.fabric, sheet.fabric);
  assert.equal(measured[0]?.source, sheet.source);
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeCleaning.part())), []);
  const squeeze = {
    type: "squeeze",
    area: 0.0002,
    greatest: 0.002,
    source: "indentation test",
    readings: [{ load: 2, depth: 0.0005 }, { load: 5, depth: 0.001 }],
  } as const;
  assert.deepEqual(
    Object.values(partYields(AutoMovieArchetypeCleaning.part({ kind: "sponge", squeeze }))),
    [squeeze],
  );
  assertObjectPart(AutoMovieArchetypeCleaning.part({ width: 0.1, length: 0.2, thickness: 0.05, kg: 0.07 }), {
    kg: 0.07,
    size: [0.1, 0.05, 0.2],
  });
  assert.throws(
    () => readObjects({ bad: AutoMovieArchetypeCleaning.part({ width: 0 }) }, ({ weigh }) => weigh("bad")),
    /positive width/,
  );
});
