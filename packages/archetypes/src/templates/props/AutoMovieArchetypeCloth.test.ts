import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCloth } from "./AutoMovieArchetypeCloth";

const { towel, sheet, flag } = AutoMovieArchetypeCloth.REFERENCE;

test.each([
  ["towel", towel],
  ["sheet", sheet],
] as const)("lays the %s flat at its reference size and mass", (model, ref) =>
  assertObjectPart(AutoMovieArchetypeCloth.part({ model }), {
    kg: ref.width * ref.length * ref.arealMass,
    size: [ref.width, ref.thickness, ref.length],
  }),
);

test("stands the flag on its staff with grip below the hoist", () => {
  const part = AutoMovieArchetypeCloth.part({ model: "flag" });
  const expectedKg = flag.staffMass + flag.width * flag.length * flag.arealMass;
  assertObjectPart(part, { kg: expectedKg, size: [undefined, flag.staffLength, undefined] });
  readObjects({ flag: part }, ({ site }) => {
    const clear = flag.staffLength - flag.width;
    assertTriple(site("flag", "grip").at, [0, 0.5 * clear, 0], "staff grip");
    assertTriple(site("flag", "hoist").at, [0.5 * flag.staffDiameter, flag.staffLength - 0.5 * flag.width, -0.5 * flag.thickness], "hoist");
  });
});

test("preserves flat corners, flag sites, authored mass and measured sheet yield", () => {
  const cloth = {
    width: 0.6, length: 1.2, thickness: 0.002, arealMass: 0.25,
    sheet: { fabric: { bending: 0.00003, shear: 36 }, source: "woven cotton fixture" },
  };
  const loose = AutoMovieArchetypeCloth.part({ ...cloth, model: "towel", color: "#386781" });
  const raised = AutoMovieArchetypeCloth.part({
    ...cloth, model: "flag", staffLength: 1.8, staffDiameter: 0.03, staffMass: 0.55,
    colors: { cloth: "#c83537", staff: "#704228" },
  });
  assert.equal(Object.keys(partYields(loose)).length, 1);
  assert.equal(Object.keys(partYields(raised)).length, 1);
  assert.deepEqual(Object.keys(AutoMovieArchetypeCloth.part({ model: "flag" }).sites!).sort(), ["grip", "hoist"]);
  readObjects({ loose, raised }, ({ site, weigh }) => {
    assertNear(weigh("loose").mass, 0.18, "towel");
    assertNear(weigh("raised").mass, 0.73, "panel and staff");
    assertTriple(site("loose", "frontLeftCorner").at, [0.3, 0.001, 0.6], "front left");
    assertTriple(site("loose", "backRightCorner").at, [-0.3, 0.001, -0.6], "back right");
    assertTriple(site("raised", "grip").at, [0, 0.6, 0], "clear grip");
    assertTriple(site("raised", "hoist").at, [0.015, 1.5, -0.001], "panel on staff");
  });
});
