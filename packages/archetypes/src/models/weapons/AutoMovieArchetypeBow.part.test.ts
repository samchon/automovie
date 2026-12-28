import assert from "node:assert/strict";
import { test } from "vitest";

import { checkPartDetailCoverage } from "../../executable/cases/internal/checkPartDetailCoverage";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBow as Bow } from "./AutoMovieArchetypeBow";

test.each([
  ["longbow", Bow.part({ kind: "longbow" }), 0.9, -0.9, []],
  ["recurve", Bow.part({ kind: "recurve" }), 0.9, -0.9, []],
  ["horseBow", Bow.part({ kind: "horseBow" }), 0.9, -0.9, []],
  ["crossbow-cranequin", Bow.part({ kind: "crossbow", spanning: "cranequin" }), 2.8, -0.425, ["trigger", "crank"]],
  ["crossbow-stirrup", Bow.part({ kind: "crossbow", spanning: "stirrup" }), 2.8, -0.425, ["trigger"]],
] as const)(
  "compiles %s at both low and high detail with coupled limbs and distinct high drawing",
  (label, part, kg, foot, bare) => {
    assertObjectPart(part, { kg, foot, bare: [...bare] });
    const report = checkPartDetailCoverage([
      {
        key: `models/weapons/AutoMovieArchetypeBow.ts#AutoMovieArchetypeBow.part:${label}`,
        owner: "AC38",
        target: "AC38:Bow",
        build: () => part,
      },
    ]);
    assert.deepEqual(report.findings, []);
    assert.equal(report.differing, 1);
  },
);

test("bends both limbs as the string is drawn back", () => {
  const bow = Bow.part({ kind: "longbow", drawTravel: 0.55, limbFlex: 28 });
  readObjects({ bow }, ({ site }) => {
    const restTip = site("bow", "upperLimb").at;
    const drawnTip = site("bow", "upperLimb", { string: 0.55 }).at;
    const restNock = site("bow", "nock").at;
    const drawnNock = site("bow", "nock", { string: 0.55 }).at;
    assert.ok(Math.abs(drawnNock[2] - restNock[2] - 0.55) <= 1e-6);
    assert.ok(
      Math.hypot(
        drawnTip[0] - restTip[0],
        drawnTip[1] - restTip[1],
        drawnTip[2] - restTip[2],
      ) > 0.05,
      "upper limb moves with string coupling",
    );
  });
});
