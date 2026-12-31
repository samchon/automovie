import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeTissueBox } from "./AutoMovieArchetypeTissueBox";

test.each([
  [{}, 0.16258, [0.225, 0.052 + 0.04, 0.115]],
  [{ kind: "cube" }, 0.16158, [0.111, 0.124 + 0.04, 0.111]],
] as const)("stands a tissue box of %j with a tissue in its slot", (params, kg, size) =>
  assertObjectPart(AutoMovieArchetypeTissueBox.part(params), { kg, size }),
);

test("draws the tissue until its lower edge leaves the slot", () =>
  readObjects({ box: AutoMovieArchetypeTissueBox.part() }, ({ site }) => {
    // The stack fills 0.7 of the 48 mm between two boards of 2 mm.
    const pull: number = 0.052 - (0.002 + 0.7 * 0.048);
    assertTriple(site("box", "pullTip").at, [0, 0.092, 0.0025], "tip in the slot");
    assertTriple(
      site("box", "pullTip", { tissuePull: pull - 1e-9 }).at,
      [0, 0.092 + pull, 0.0025],
      "tip drawn out",
    );
    assert.throws(() => site("box", "pullTip", { tissuePull: pull + 1e-3 }));
    assertTriple(site("box", "mouth", { tissuePull: 0.01 }).at, [0, 0.052, 0], "slot stays");
    // One hand holds each end, and the left one is at +X.
    assertTriple(site("box", "leftGrip").out, [1, 0, 0], "left end");
    assertTriple(site("box", "rightGrip").at, [-0.1125, 0.026, 0], "right end");
  }));

test("binds measured sheet to tissueTip in TissueBox", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "sheet test" };
  const part = AutoMovieArchetypeTissueBox.part({ sheet });
  const straight = AutoMovieArchetypeTissueBox.part({
    sheet, fanHeight: 0.012, fanSway: 0.003, tipWidth: 0.04, tipSway: 0.006,
  });
  const end = 0.052 - (0.002 + 0.7 * 0.048);
  readObjects({ part, straight }, ({ site, weigh }) => {
    assert.equal(weigh("part").mass, weigh("straight").mass);
    for (const tissuePull of [0, end / 2, end]) {
      assertTriple(site("part", "pullTip", { tissuePull }).at,
        [0, 0.092 + tissuePull, 0], "supported tip");
      assertTriple(site("straight", "pullTip", { tissuePull }).at,
        [0, 0.092 + tissuePull, 0], "rigid folds do not move the sheet");
      const root = site("part", "tissueRoot", { tissuePull });
      assertTriple(root.at, [0, 0.052 + tissuePull, 0], "root");
      assertTriple(root.out, [0, -1, 0], "root down");
      assertTriple(site("part", "mouth", { tissuePull }).at, [0, 0.052, 0], "mouth");
    }
  });
  const measured = Object.entries(partYields(part));
  assert.equal(measured.length, 1);
  for (const [name, value] of measured) {
    assert.match(name, /tissueTip/);
    assert.equal(value.type, "sheet");
    assert.equal(value.along, "y");
    assert.deepEqual(value.fabric, sheet.fabric);
    assert.equal(value.source, sheet.source);
    assert.equal(new Set(value.held).size, 1);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeTissueBox.part())), []);
});
