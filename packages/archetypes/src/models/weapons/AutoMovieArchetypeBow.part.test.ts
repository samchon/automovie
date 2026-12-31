import assert from "node:assert/strict";
import { test } from "vitest";


import { checkPartDetailCoverage } from "../../executable/cases/internal/checkPartDetailCoverage";
import { assertPartPlay } from "../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBow } from "./AutoMovieArchetypeBow";
import { AutoMovieArchetypeHandgun } from "./AutoMovieArchetypeHandgun";
import { AutoMovieArchetypeStagePercussionRifle } from "./AutoMovieArchetypeStagePercussionRifle";

test("keeps the stage trigger face toward the finger throughout its slide", () =>
  readObjects({
    pistol: AutoMovieArchetypeHandgun.part({ triggerTravel: 0.012 }),
    rifle: AutoMovieArchetypeStagePercussionRifle.part({ cap: true }),
    cranequin: AutoMovieArchetypeBow.part({ kind: "crossbow", spanning: "cranequin" }),
    stirrup: AutoMovieArchetypeBow.part({ kind: "crossbow", spanning: "stirrup", triggerTravel: 0.012 }),
  }, ({ site }) => {
    for (const [id, travel] of [["pistol", 0.012], ["rifle", 0.006]] as const) {
      const [x, y, z] = site(id, "trigger").at;
      for (const trigger of [0, travel / 2, travel]) {
        const face = site(id, "triggerFace", { trigger });
        assertTriple(face.out, [0, 0, 1], id);
        assertTriple(face.at, [x, y, z - trigger], id);
        assert.deepEqual(face, site(id, "trigger", { trigger }));
      }
    }
    for (const [id, travel] of [["cranequin", 0.01], ["stirrup", 0.012]] as const) {
      const grip = site(id, "grip");
      for (const trigger of [0, travel / 2, travel]) {
        const face = site(id, "triggerFace", { trigger });
        assertTriple(face.out, [0, -1, 0], id);
        assertTriple(face.at, [0, -0.06 + trigger, 0.2125], id);
        assert.deepEqual(site(id, "grip", { trigger }), grip);
      }
    }
  }));

test.each([
  ["longbow", AutoMovieArchetypeBow.part({ kind: "longbow" }), 0.9, -0.9, []],
  ["recurve", AutoMovieArchetypeBow.part({ kind: "recurve" }), 0.9, -0.9, []],
  ["horseBow", AutoMovieArchetypeBow.part({ kind: "horseBow" }), 0.9, -0.9, []],
  ["crossbow-cranequin", AutoMovieArchetypeBow.part({ kind: "crossbow", spanning: "cranequin" }), 2.8, -0.425, ["trigger", "crank"]],
  ["crossbow-stirrup", AutoMovieArchetypeBow.part({ kind: "crossbow", spanning: "stirrup" }), 2.8, -0.425, ["trigger"]],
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
  const bow = AutoMovieArchetypeBow.part({ kind: "longbow", drawTravel: 0.55, limbFlex: 28 });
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

test("the cranequin draws the string with the crank and lets it stay back", () => {
  const bow = AutoMovieArchetypeBow.part({ kind: "crossbow", spanning: "cranequin", drawTravel: 0.24 });
  const start = { string: 0, crank: 0 };
  const wound = { string: 0.024, crank: 1080 };
  assertPartPlay(bow, [start, wound, { ...wound, crank: 0 }]);
  assertPartPlay(bow, [start, { string: 0, crank: 1080 }], "stringPush");
});

for (const spanning of ["stirrup", "cranequin"] as const)
  test(`the ${spanning} crossbow catches at full draw until the trigger is pressed`, () => {
    const bow = AutoMovieArchetypeBow.part({ kind: "crossbow", spanning, drawTravel: 0.24, triggerTravel: 0.012 });
    const rest = { string: 0, trigger: 0 };
    const drawn = { string: 0.24, trigger: 0 };
    assertPartPlay(bow, [rest, drawn, { ...drawn, trigger: 0.012 }, { ...rest, trigger: 0.012 }]);
    assertPartPlay(bow, [rest, drawn, rest], "stringSear");
  });

test("draws two taut strands from the limb tips to the moving nock", () => {
  const bow = AutoMovieArchetypeBow.part({ kind: "longbow", length: 1.8, drawTravel: 0.55, limbFlex: 28 });
  for (const side of ["upper", "lower"]) {
    const limb = `${side}Limb`;
    const line = bow.lines?.[`${side}String`];
    assert.deepEqual(line?.from, { at: { use: limb, name: "tip" } });
    assert.deepEqual(line?.to, { at: { use: "string", name: "track" } });
    assert.deepEqual(line?.tension, { leader: "string", follower: limb });
  }
  readObjects({ bow }, ({ site }) => {
    for (const string of [0, 0.275, 0.55]) {
      const [x, y, z] = site("bow", "nock", { string }).at;
      assertTriple([x, y, z], [0, 0, string], "nock travel");
      const upper = site("bow", "upperLimb", { string }).at;
      const lower = site("bow", "lowerLimb", { string }).at;
      assertTriple(lower, [upper[0], -upper[1], upper[2]], "paired tips");
      for (const [a, b, c] of [upper, lower])
        assert.ok(Math.abs(Math.hypot(a - x, b - y, c - z) - 0.9) <= 1e-9, "taut half-string");
    }
  });
});
