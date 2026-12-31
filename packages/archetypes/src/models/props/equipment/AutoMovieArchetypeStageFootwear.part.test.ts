import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageFootwear } from "./AutoMovieArchetypeStageFootwear";

test.each(AutoMovieArchetypeStageFootwear.KINDS)(
  "stands a stage %s on its sole at its reference mass with all 5 sites",
  (kind) => {
    const part = AutoMovieArchetypeStageFootwear.part({ kind });
    assertObjectPart(part, {
      kg: AutoMovieArchetypeStageFootwear.REFERENCE[kind].mass!,
      tolerance: 2e-3,
    });
    assert.deepEqual(
      Object.keys(part.sites!).sort(),
      ["grip", "leftGrip", "mouth", "rightGrip", "wear"],
    );
  },
);

test("aims pull grip backward and side grips outward", () =>
  readObjects({ shoe: AutoMovieArchetypeStageFootwear.part({ kind: "shoe" }) }, ({ site }) => {
    assertTriple(site("shoe", "grip").out, [0, 0, -1], "grip out");
    assertTriple(site("shoe", "leftGrip").out, [1, 0, 0], "leftGrip out");
    assertTriple(site("shoe", "rightGrip").out, [-1, 0, 0], "rightGrip out");
    assertTriple(site("shoe", "mouth").out, [0, 0, -1], "mouth out");
  }));

test("binds measured cloth to the sock around the foot", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "cloth test" };
  const measured = partYields(AutoMovieArchetypeStageFootwear.part({ kind: "sock", sheet }));
  const panels = ["heel", "left-upper", "right-upper", "sole", "toe"];
  const names = new Set(Object.keys(measured).map((key) => key.split(":")[0]));
  assert.deepEqual(names, new Set(panels));
  for (const [key, value] of Object.entries(measured)) {
    assert.equal(value.type, "sheet");
    assert.deepEqual(value.fabric, sheet.fabric);
    assert.equal(value.source, sheet.source);
    assert.ok(value.held.length > 0, key);
    assert.equal(value.along, key.startsWith("toe:") ? "z" : "y");
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeStageFootwear.part({ kind: "sock" }))), []);
});

test("holds the sole, uppers, toe and heel at their own sites on both footwear cuts", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "footwear specimen" };
  for (const kind of AutoMovieArchetypeStageFootwear.KINDS) {
    const size = { kind, length: 0.285, width: 0.135, height: 0.06, mass: 0.25 };
    const soft = prepareArchetype(AutoMovieArchetypeStageFootwear.create({ ...size, sheet }));
    const rigid = prepareArchetype(AutoMovieArchetypeStageFootwear.create(size));
    readObjects({ shoe: AutoMovieArchetypeStageFootwear.part({ kind }), cloth: AutoMovieArchetypeStageFootwear.part({ kind, sheet }) }, ({ site }) => {
      const laws = requireArchetypeFixture(archetypeFamilyCompiler.model.product(soft.publication, { type: "yields" }));
      assert.deepEqual(requireArchetypeFixture(archetypeFamilyCompiler.model.product(rigid.publication, { type: "yields" })), {});
      assert.equal(Object.keys(laws).length, 5);
      for (const [name, support] of Object.entries({
        sole: "wear", "left-upper": "leftGrip", "right-upper": "rightGrip", toe: "mouth", heel: "grip",
      })) {
        const law = laws[name]!;
        assert.equal(law.type, "sheet");
        assert.deepEqual(law.held, [support]);
        assert.equal(law.along, name === "toe" ? "z" : "y");
        assert.deepEqual(law.fabric, sheet.fabric);
        assert.deepEqual(site("cloth", support), site("shoe", support));
      }
    });
  }
});

test("puts the pull above and behind the heel of a measured shoe", () =>
  readObjects({
    shoe: AutoMovieArchetypeStageFootwear.part({
      kind: "shoe", length: 0.3, height: 0.07, heelSeat: 0.025, soleThickness: 0.015,
      toeDepth: 0.04, wall: 0.01, pullRise: 0.055, pullBack: 0.02,
      pullDiameter: 0.022, stayDiameter: 0.008, pullSpan: 0.07,
    }),
  }, ({ site }) => {
    assertTriple(site("shoe", "wear").at, [0, 0.015, -0.125], "heel");
    assertTriple(site("shoe", "grip").at, [0, 0.14, -0.18], "pull");
    assertTriple(site("shoe", "mouth").at, [0, 0.085, 0.15], "rim");
  }));
