import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBlanket } from "./AutoMovieArchetypeBlanket";

const { throw: sofa, duvet, quilt } = AutoMovieArchetypeBlanket.REFERENCE;

test.each([
  ["throw", sofa],
  ["duvet", duvet],
  ["quilt", quilt],
] as const)("lays the %s blanket flat at its reference size and mass", (kind, ref) =>
  assertObjectPart(AutoMovieArchetypeBlanket.part({ kind }), {
    kg: ref.width * ref.length * ref.arealMass,
    size: [ref.width, ref.thickness, ref.length],
  }),
);

test("places edge pinches, drape face and optional fold site", () => {
  const sheet = { fabric: { bending: 0.00006, shear: 42 }, source: "blanket fixture" };
  const measured = AutoMovieArchetypeBlanket.part({
    kind: "throw",
    fold: 0.3,
    width: 1.2,
    length: 2,
    thickness: 0.004,
    arealMass: 0.35,
    build: { edge: 0.3, flat: 0.8, foldBand: 0.15 },
    sheet,
  });
  const laws = Object.values(partYields(measured));
  assert.equal(laws.length, 1);
  assert.deepEqual(laws[0], { type: "sheet", along: "z", ...sheet, held: ["body:base"] });
  readObjects(
    {
      plain: AutoMovieArchetypeBlanket.part({ kind: "throw" }),
      folded: AutoMovieArchetypeBlanket.part({ kind: "throw", fold: 0.4 }),
      measured,
    },
    ({ site, sites, weigh }) => {
      assertNear(weigh("measured").mass, 0.84, "blanket");
      assertTriple(site("measured", "leftTopEdge").at, [0.6, 0.002, -1], "corner");
      assertTriple(site("measured", "centerDrape").at, [0, 0.004, 0], "drape");
      assertTriple(site("measured", "foldCenter").at, [0, 0.004, -0.7], "fold");
      assert.ok(!sites("plain").includes("foldCenter"));
      assert.ok(sites("folded").includes("foldCenter"));
      assertTriple(site("plain", "topEdge").at, [0, 0.5 * sofa.thickness, -0.5 * sofa.length], "top");
    },
  );
});
