import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";

import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageJacket } from "./AutoMovieArchetypeStageJacket";

test("declares a short-sleeve stage jacket centred on its upper back with zip slider and all 17 sites", () => {
  const ref = AutoMovieArchetypeStageJacket.REFERENCE;
  const part = AutoMovieArchetypeStageJacket.part();
  assertObjectPart(part, {
    kg: ref.mass!,
    foot: -ref.length!,
    size: [undefined, ref.length!, undefined],
    bare: ["zip"],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), [
    "backCollar",
    "frontLeftEdge",
    "frontLeftSeam",
    "frontRightEdge",
    "frontRightSeam",
    "grip",
    "leftLapel",
    "leftPocket",
    "leftShoulderSeam",
    "leftSleeveExit",
    "leftSleeveMouth",
    "rightLapel",
    "rightPocket",
    "rightShoulderSeam",
    "rightSleeveExit",
    "rightSleeveMouth",
    "wear",
  ]);
  return readObjects({ jacket: part }, ({ site }) => {
    assertTriple(site("jacket", "wear").at, [0, 0, 0], "wear");
    assertTriple(site("jacket", "grip").out, [0, 0, 1], "grip out");
    assertTriple(site("jacket", "backCollar").out, [0, 0, -1], "backCollar out");
  });
});

test("supports yielding cloth sheet on fronts and sleeves", () => {
  const part = AutoMovieArchetypeStageJacket.part({
    sheet: { fabric: { bending: 1e-4 }, source: "stage cotton" },
  });
  assertObjectPart(part, {
    kg: AutoMovieArchetypeStageJacket.REFERENCE.mass!,
    foot: -AutoMovieArchetypeStageJacket.REFERENCE.length!,
    bare: ["zip"],
    tolerance: 2e-3,
  });
  assert.ok("left-front" in part.uses);
});

test("binds measured cloth to body, sleeve and pocket panels", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "cloth test" };
  const measured = partYields(AutoMovieArchetypeStageJacket.part({ sheet }));
  readObjects({ jacket: AutoMovieArchetypeStageJacket.part({ sheet, zipTravel: 0.12 }) }, ({ site }) => {
    const left = site("jacket", "leftPocket").at;
    assert.ok(left[0] > 0);
    for (const zip of [0, 0.06, 0.12]) {
      assertTriple(site("jacket", "leftPocket", { zip }).at, left, "left pocket stays");
      assertTriple(site("jacket", "rightPocket", { zip }).at, [-left[0], left[1], left[2]], "right pocket");
    }
  });
  readPartPieces(AutoMovieArchetypeStageJacket.part({ sheet, zipTravel: 0.12 }), (extent) => {
    const start = extent("zipPull").y.low;
    for (const zip of [0.06, 0.12])
      assert.ok(Math.abs(extent("zipPull", { zip }).y.low - start - zip) < 1e-9);
  });
  const sidePanels = [
    "front", "side", "sleeve-front", "sleeve-back", "sleeve-inner", "sleeve-outer",
    "pocket-top", "pocket-bottom", "pocket-back", "pocket-left", "pocket-right",
  ];
  const panels = [
    "back",
    "collar-band",
    ...["left", "right"].flatMap((side) => sidePanels.map((panel) => `${side}-${panel}`)),
  ];
  const names = new Set(Object.keys(measured).map((key) => key.split(":")[0]));
  assert.deepEqual(names, new Set(panels));
  for (const [key, value] of Object.entries(measured)) {
    assert.equal(value.type, "sheet");
    assert.deepEqual(value.fabric, sheet.fabric);
    assert.equal(value.source, sheet.source);
    assert.ok(value.held.length > 0, key);
    assert.equal(value.along, /pocket-(top|bottom)/.test(key) ? "x" : "y");
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeStageJacket.part({}))), []);
});

test("the model suspends each of the ten lining panels at its own pocket", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "lining specimen" };
  const size = { width: 0.39, depth: 0.3, length: 0.48, sleeveWidth: 0.19, sleeveLength: 0.04,
    zipTravel: 0.15, mass: 0.46 };
  const model = prepareArchetype(AutoMovieArchetypeStageJacket.create({ ...size, sheet }));
  readObjects({ part: AutoMovieArchetypeStageJacket.part({ sheet }) }, () => {
    const laws = requireArchetypeFixture(archetypeFamilyCompiler.model.product(model.publication, { type: "yields" }));
    assert.equal(Object.keys(laws).length, 24);
    for (const side of ["left", "right"] as const)
      for (const panel of ["top", "bottom", "back", "left", "right"]) {
        const law = laws[`${side}-pocket-${panel}`]!;
        assert.equal(law.type, "sheet");
        assert.deepEqual(law.held, [`${side}Pocket`]);
        assert.equal(law.along, panel === "top" || panel === "bottom" ? "x" : "y");
        assert.deepEqual(law.fabric, sheet.fabric);
      }
  });
});

test("locates the collar, two pockets and rear seams on independently sized panels", () =>
  readObjects({
    coat: AutoMovieArchetypeStageJacket.part({
      width: 0.4, depth: 0.3, length: 0.5, sleeveLength: 0.05,
      wall: 0.01, backRoom: 0.1, frontWidth: 0.16, shoulderSeam: 0.165,
      collarHeight: 0.04, collarDiameter: 0.03, collarLength: 0.065,
      pocketAcross: 0.02, pocketWidth: 0.095, pocketDrop: 0.08, pocketDepth: 0.1,
      pocketMouth: 0.04, pocketRoom: 0.025, lining: 0.002, pullWidth: 0.025,
      pullHeight: 0.02, zipStop: 0.012,
    }),
  }, ({ site }) => {
    assertTriple(site("coat", "grip").at, [0, -0.05, 0.18], "collar");
    assertTriple(site("coat", "leftPocket").at, [0.14, -0.355, 0.165], "left pocket");
    assertTriple(site("coat", "rightPocket").at, [-0.14, -0.355, 0.165], "right pocket");
    assertTriple(site("coat", "leftShoulderSeam").at, [0.165, -0.05, -0.255], "seam");
  }));
