import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { partYields } from "../../../internal/test/parts/partYields";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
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

test("places edge pinches, drape face and optional fold site on a blanket", () => {
  const sheet = { fabric: { bending: 0.00006, shear: 42 }, source: "blanket fixture" };
  const measured = AutoMovieArchetypeBlanket.part({
    kind: "throw", fold: 0.3, width: 1.2, length: 2, thickness: 0.004, arealMass: 0.35,
    build: { edge: 0.3, flat: 0.8, foldBand: 0.15 }, sheet,
  });
  const laws = Object.values(partYields(measured));
  assert.equal(laws.length, 1);
  const law = laws[0]!;
  assert.equal(law.type, "sheet");
  assert.deepEqual(law.fabric, sheet.fabric);
  assert.equal(law.source, sheet.source);
  assert.equal(law.along, "z");
  assert.deepEqual(law.held, []);
  readObjects(
    { plain: AutoMovieArchetypeBlanket.part({ kind: "throw" }), folded: AutoMovieArchetypeBlanket.part({ kind: "throw", fold: 0.4 }), measured },
    ({ site, sites, weigh, compiler }) => {
      assertNear(weigh("measured").mass, 0.84, "blanket");
      assertTriple(site("measured", "leftTopEdge").at, [0.6, 0.002, -1], "corner");
      assertTriple(site("measured", "foldCenter").at, [0, 0.004, -0.7], "fold from top");
      const contacts = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id: "measured" }, { type: "affordances" },
      ));
      const fold = contacts.find(({ id }) => id === "foldCenter")?.surface;
      assert.ok(fold?.type === "patch");
      const [first, , opposite] = fold.outline;
      assertNear(opposite!.x - first!.x, 1.1936, "flat width");
      assertNear(opposite!.z - first!.z, 0.3, "fold band");
      const edge = contacts.find(({ id }) => id === "topEdge")?.surface;
      assert.ok(edge?.type === "line");
      assertNear(edge.radius, 0.0006, "edge radius");
      assert.ok(!sites("plain").includes("foldCenter"));
      assert.ok(sites("folded").includes("foldCenter"));
      assertTriple(site("plain", "topEdge").at, [0, 0.5 * sofa.thickness, -0.5 * sofa.length], "top");
      assertTriple(site("plain", "centerDrape").at, [0, sofa.thickness, 0], "drape");
      assertTriple(
        site("folded", "foldCenter").at,
        [0, sofa.thickness, 0.4 - 0.5 * sofa.length],
        "fold",
      );
    },
  );
});
