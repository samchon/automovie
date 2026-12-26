import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeClinicalMedical } from "./AutoMovieArchetypeClinicalMedical";

const { REFERENCE, create } = AutoMovieArchetypeClinicalMedical;

describe("AutoMovieArchetypeClinicalMedical", (): void => {
  test("hangs a measured tube from its yoke with the chestpiece on it", (): void => {
    const tube = { stretch: null, bend: 0.002, twist: 0.001, damping: 0.9, source: "Authored for this test." };
    const publication = requireArchetypeFixture(compiler.model.compile(
      create({ kind: "stethoscope", ...REFERENCE.stethoscope, tube }),
    ));
    const yields = requireArchetypeFixture(compiler.model.product(publication, { type: "yields" }));
    const stem = yields.stem;
    assert.ok(stem?.type === "cord");
    // The chest is a turned body, whose bands the tube carries one by one.
    const carried = new Set(stem.carries?.map((id) => id.replace(/^\["(\w+)",\d+\]$/, "$1")));
    assert.deepEqual({ ...stem, carries: [...carried] }, {
      type: "cord",
      matter: tube,
      held: ["tubeRoot"],
      carries: ["diaphragm", "chest", "chestStem"],
    });
  });

  test("keeps a loaded stretcher's canvas off the ground", (): void => {
    assertArchetypeFault(
      create({ kind: "stretcher", ...REFERENCE.stretcher, sag: 0.2 }), "The loaded canvas stays off the ground.",
    );
  });

  test("reports a cap shorter than the needle", (): void => {
    assertArchetypeFault(
      create({ kind: "needleCap", ...REFERENCE.needleCap, capLength: 0.01 }), "The cap covers the needle and its hub.",
    );
  });
});
