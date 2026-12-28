import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBlanket as Blanket } from "./AutoMovieArchetypeBlanket";

const { throw: sofa, duvet, quilt } = Blanket.REFERENCE;

test.each([
  ["throw", sofa],
  ["duvet", duvet],
  ["quilt", quilt],
] as const)("lays the %s blanket flat at its reference size and mass", (kind, ref) =>
  assertObjectPart(Blanket.part({ kind }), {
    kg: ref.width * ref.length * ref.arealMass,
    size: [ref.width, ref.thickness, ref.length],
  }),
);

test("places edge pinches, drape face and optional fold site on a blanket", () =>
  readObjects(
    { plain: Blanket.part({ kind: "throw" }), folded: Blanket.part({ kind: "throw", fold: 0.4 }) },
    ({ site, sites }) => {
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
  ));
