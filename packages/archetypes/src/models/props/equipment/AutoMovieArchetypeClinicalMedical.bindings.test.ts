import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { comparePartProducts } from "../../../internal/test/part-changes/comparePartProducts";
import { nameInput } from "../../../internal/test/part-changes/nameInput";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeClinicalMedical } from "./AutoMovieArchetypeClinicalMedical";

type Size = AutoMovieArchetypeClinicalMedical.PartMeasure;

/** These members retain their physical surface when the parent requests high detail. */
const retained = {
  stethoscope: ["chestStem", "headSpring", "leftArm", "leftEarTube", "rightArm", "rightEarTube", "stem", "yoke"],
  syringe: ["barrel", "mark0", "mark1", "mark2", "mark3", "mark4", "rod", "rodRib", "shoulder"],
  needleCap: [],
  thermometer: ["body", "cover", "nose", "screen"],
  bandage: ["roll"],
  stretcher: ["canvas", "leftPole", "leftSleeve", "rightPole", "rightSleeve", "spreaderFoot", "spreaderHead"],
};

for (const [kind, size, make, state] of [
  ["stethoscope", 0.51, (stemLength: Size) => AutoMovieArchetypeClinicalMedical.part({ stemLength }), {}],
  ["syringe", 0.04, (stroke: Size) => AutoMovieArchetypeClinicalMedical.part({ kind: "syringe", stroke }), { plunger: 0.02 }],
  ["needleCap", 0.04, (capLength: Size) => AutoMovieArchetypeClinicalMedical.part({ kind: "needleCap", capLength }), {}],
  ["thermometer", 0.001, (travel: Size) => AutoMovieArchetypeClinicalMedical.part({ kind: "medicalThermometer", travel }), { button: 0.0005 }],
  ["bandage", 0.05, (diameter: Size) => AutoMovieArchetypeClinicalMedical.part({ kind: "bandageRoll", diameter }), { unwound: 0.5 }],
  ["stretcher", 0.58, (width: Size) => AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", width, sag: 0.04 }), { load: 0.5 }],
] as const)
  test(`preserves the ${kind} when a parent names its size or requests high detail`, () => {
    const compiler = new AutoMovieCompiler({ brands: types });
    try {
      const literal = readPartProducts(compiler, make(size), state);
      assert.deepEqual(literal.errors, []);
      assert.ok(literal.solids && Object.keys(literal.solids).length > 0);
      assert.ok(literal.weight && literal.weight.mass > 0);
      for (const [name, value] of Object.entries(state))
        assert.equal(literal.controls?.[name], value);
      const named = readPartProducts(compiler, nameInput(make, "m", size), state);
      const { dimensions: _draw, ...changes } = comparePartProducts(literal, named);
      for (const [field, differences] of Object.entries(changes))
        assert.deepEqual(differences, [], field);
      const high = readPartProducts(compiler, AutoMovieArchetypePart.use(make(size), { detail: "high" }), state);
      assert.deepEqual(literal.warnings, []);
      assert.deepEqual(high.warnings, retained[kind].map((member) => ({
        kind: "missing",
        path: `$.root.uses.${member}`,
        value: `thing/${member}`,
        reason: `High detail requested on "thing/${member}", but no replacement drawing was supplied. Retaining base surface.`,
      })));
      // One replacement mesh covers all cells of a drawn member. Only its first cell remains visible.
      assert.ok(literal.looks && high.looks);
      assert.deepEqual(Object.keys(high.looks), Object.keys(literal.looks));
      const original = new Set<string>(retained[kind]);
      const drawn = new Set<string>();
      for (const [id, material] of Object.entries(literal.looks)) {
        // Split solids publish each cell as [member:leaf, index].
        const member = id.replace(/^\["/, "").split(":")[0]!;
        const replacement = !original.has(member);
        if (replacement && drawn.has(member)) {
          assert.equal(material.opacity, 1, id);
          assert.equal(high.looks[id]?.opacity, 0, id);
        } else {
          assert.deepEqual(high.looks[id], material, id);
          drawn.add(member);
        }
      }
      const { looks: _appearance, warnings: _checked, ...physical } = comparePartProducts(literal, high);
      for (const [field, differences] of Object.entries(physical))
        assert.deepEqual(differences, [], field);
    } finally {
      compiler.close();
    }
  });

for (const [name, fit] of [
  ["needle length", { needleLength: 0.023 }],
  ["mating hub", { build: { hub: { width: 0.31, length: 0.45 } } }],
] as const)
  test(`keeps the same cap when only the syringe's ${name} changes`, () => {
    const compiler = new AutoMovieCompiler({ brands: types });
    try {
      const read = (input: AutoMovieArchetypeClinicalMedical.IPartParams) => readPartProducts(compiler, AutoMovieArchetypeClinicalMedical.part(input));
      const stock = read({ kind: "needleCap" });
      const other = read({ kind: "needleCap", ...fit });
      const longer = read({ kind: "needleCap", capLength: 0.04, ...fit });
      for (const cap of [stock, other, longer]) {
        assert.deepEqual(cap.errors, []);
        assert.ok(cap.weight);
      }
      assert.deepEqual(other.solids, stock.solids);
      assert.deepEqual(other.sites, stock.sites);
      assert.notDeepEqual(longer.solids, stock.solids);
      assert.notEqual(longer.weight!.mass, stock.weight!.mass);
      assertNear(stock.weight!.mass, 0.001, "reference cap");
      assertNear(other.weight!.mass, 0.001, "same cap on a different syringe");
      assert.deepEqual(other.masses, stock.masses);
      assert.deepEqual(other.weight, stock.weight);
    } finally {
      compiler.close();
    }
  });

test("cuts the mounted yoke and thermometer case to their own bevels without moving the controls", () => {
  const compiler = new AutoMovieCompiler({ brands: types });
  try {
    const { yoke } = AutoMovieArchetypeClinicalMedical.BUILDS.stethoscope;
    for (const [stock, changed] of [
      [AutoMovieArchetypeClinicalMedical.part(), AutoMovieArchetypeClinicalMedical.part({ build: { yoke: { ...yoke, bevel: 0.1 } } })],
      [AutoMovieArchetypeClinicalMedical.part({ kind: "medicalThermometer" }),
        AutoMovieArchetypeClinicalMedical.part({ kind: "medicalThermometer", build: { bevel: 0.08 } })],
    ] as const) {
      const before = readPartProducts(compiler, stock);
      const after = readPartProducts(compiler, changed);
      assert.deepEqual(before.errors, []);
      assert.deepEqual(after.errors, []);
      assert.notDeepEqual(after.solids, before.solids);
      assert.deepEqual(after.sites, before.sites);
      assert.deepEqual(after.controls, before.controls);
    }
  } finally {
    compiler.close();
  }
});

test("publishes the mounted ear and stretcher pairs in both directions", () => {
  const compiler = new AutoMovieCompiler({ brands: types });
  try {
    for (const [instrument, pairs] of [
      [AutoMovieArchetypeClinicalMedical.part(), [["leftEarpiece", "rightEarpiece"]]],
      [AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher" }), [
        ["leftHeadGrip", "rightHeadGrip"], ["leftFootGrip", "rightFootGrip"],
      ]],
    ] as const) {
      const result = readPartProducts(compiler, instrument);
      assert.deepEqual(result.errors, []);
      assert.deepEqual(result.symmetries?.flatMap(({ parts }) => parts), pairs.flatMap(([from, to]) =>
        [{ from, to }, { from: to, to: from }]));
    }
  } finally {
    compiler.close();
  }
});
