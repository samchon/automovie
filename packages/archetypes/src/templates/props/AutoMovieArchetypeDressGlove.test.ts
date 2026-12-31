import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { readObjects } from "../../internal/test/parts/readObjects";
import * as equipment from "../../models/props/equipment/AutoMovieArchetypeDressGlove";
import { AutoMovieArchetypeDressGlove } from "./AutoMovieArchetypeDressGlove";

test.each(AutoMovieArchetypeDressGlove.CHOICES.kind)(
  "stands a %s dress glove on its cuff at its reference height and mass",
  (kind) => {
    const ref = AutoMovieArchetypeDressGlove.REFERENCE[kind];
    const part = AutoMovieArchetypeDressGlove.part({ kind, side: "right" });
    assertObjectPart(part, {
      kg: ref.mass,
      size: [undefined, ref.cuffLength + ref.handLength, ref.palmDepth],
      tolerance: 2e-3,
    });
    assert.deepEqual(
      Object.keys(part.sites!).sort(),
      ["cuffMouth", "cuffPull", "indexTipPull", "middleTipPull", "wear"],
    );
  },
);

test("mirrors left and right gloves along X", () =>
  readObjects(
    {
      left: AutoMovieArchetypeDressGlove.part({ kind: "leather", side: "left" }),
      right: AutoMovieArchetypeDressGlove.part({ kind: "leather", side: "right" }),
    },
    ({ site }) => {
      assertTriple(site("left", "cuffMouth").out, [0, -1, 0], "cuffMouth out");
      assert.ok(site("left", "indexTipPull").at[0] < 0, "left index lies toward -X");
      assert.ok(site("right", "indexTipPull").at[0] > 0, "right index lies toward +X");
    },
  ));

test("binds measured cloth to the palm and all five finger stalls", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "cloth test" };
  const measured = partYields(AutoMovieArchetypeDressGlove.part({ kind: "knit", sheet }));
  const panels = ["palm", "digit1", "digit2", "digit3", "digit4", "digit5"];
  const names = new Set(Object.keys(measured).map((key) => key.split(":")[0]));
  assert.deepEqual(names, new Set(panels));
  for (const [key, value] of Object.entries(measured)) {
    assert.equal(value.type, "sheet");
    assert.deepEqual(value.fabric, sheet.fabric);
    assert.equal(value.source, sheet.source);
    assert.ok(value.held.length > 0, key);
    assert.equal(value.along, "y");
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeDressGlove.part({ kind: "knit" }))), []);
});

test("both hands support the glove palm and each finger at wear", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "glove specimen" };
  for (const kind of AutoMovieArchetypeDressGlove.CHOICES.kind)
    for (const side of ["left", "right"] as const) {
      const glove = AutoMovieArchetypeDressGlove.part({ kind, side, sheet });
      const { publication } = prepareArchetype(equipment.AutoMovieArchetypeDressGlove.create({ ...AutoMovieArchetypeDressGlove.REFERENCE[kind], kind, side, sheet }));
      readObjects({ glove }, ({ site }) => {
        const laws = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "yields" }));
        assert.deepEqual(Object.keys(laws).sort(), ["digit1", "digit2", "digit3", "digit4", "digit5", "palm"]);
        for (const law of Object.values(laws)) {
          assert.equal(law.type, "sheet");
          assert.deepEqual(law.held, ["wear"]);
          assert.deepEqual(law.fabric, sheet.fabric);
        }
        assert.equal(Object.keys(partYields(glove)).length, 6);
        assert.ok(site("glove", "indexTipPull").at[0] * (side === "left" ? -1 : 1) > 0);
      });
    }
});

test("places the index pull from the cuff and the chosen finger shortening", () =>
  readObjects({
    glove: AutoMovieArchetypeDressGlove.part({
      side: "right", handLength: 0.2, cuffLength: 0.07,
      palmWidth: 0.096, palmDepth: 0.04, thickness: 0.002,
      build: { short: { index: 1, middle: 0, ring: 0.8, little: 2.5 } },
    }),
  }, ({ site }) => {
    assertTriple(site("glove", "wear").at, [0, 0.07, 0], "wrist");
    assertTriple(site("glove", "cuffPull").at, [0, 0, 0.02], "cuff");
    assertTriple(site("glove", "indexTipPull").at, [0.036, 0.258, 0], "index");
  }));
