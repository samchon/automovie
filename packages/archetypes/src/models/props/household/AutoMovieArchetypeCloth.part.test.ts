import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCloth as Cloth } from "./AutoMovieArchetypeCloth";

const { towel, sheet, flag } = Cloth.REFERENCE;

test.each([
  ["towel", towel],
  ["sheet", sheet],
] as const)("lays the %s flat at its reference size and mass", (model, ref) =>
  assertObjectPart(Cloth.part({ model }), {
    kg: ref.width * ref.length * ref.arealMass,
    size: [ref.width, ref.thickness, ref.length],
  }),
);

test("stands the flag on its staff with grip below the hoist", () => {
  const part = Cloth.part({ model: "flag" });
  const expectedKg: number = flag.staffMass + flag.width * flag.length * flag.arealMass;
  assertObjectPart(part, {
    kg: expectedKg,
    size: [undefined, flag.staffLength, undefined],
  });
  readObjects({ flag: part }, ({ site }) => {
    const clear: number = flag.staffLength - flag.width;
    assertTriple(site("flag", "grip").at, [0, 0.5 * clear, 0], "staff grip");
    assertTriple(
      site("flag", "hoist").at,
      [0.5 * flag.staffDiameter, flag.staffLength - 0.5 * flag.width, -0.5 * flag.thickness],
      "hoist",
    );
  });
});

test("exposes all four corners on a towel and grip and hoist on a flag", () => {
  assert.deepEqual(Object.keys(Cloth.part({ model: "towel" }).sites!).sort(), [
    "backLeftCorner",
    "backRightCorner",
    "frontLeftCorner",
    "frontRightCorner",
  ]);
  assert.deepEqual(Object.keys(Cloth.part({ model: "flag" }).sites!).sort(), ["grip", "hoist"]);
});
