import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePackingTools } from "./AutoMovieArchetypePackingTools";

const { boxCutter, packingTapeDispenser } =
  AutoMovieArchetypePackingTools.REFERENCE;
type Changes = Partial<
  Record<AutoMovieArchetypePackingTools.Dimension, number>
>;

const cutter = (changes: Changes): boolean =>
  archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypePackingTools.create({
      kind: "boxCutter",
      ...boxCutter,
      ...changes,
    }),
  ).success;

const dispenser = (changes: Changes): boolean =>
  archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypePackingTools.create({
      kind: "packingTapeDispenser",
      ...packingTapeDispenser,
      ...changes,
    }),
  ).success;

describe("AutoMovieArchetypePackingTools", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(cutter({}));
    assert.ok(dispenser({}));
  });

  test("reports a dimension of the other kind", (): void => {
    assert.ok(!cutter({ rollDiameter: packingTapeDispenser.rollDiameter }));
    assert.ok(!dispenser({ bladeLength: boxCutter.bladeLength }));
  });

  test("reports a blade wider than its body", (): void => {
    assert.ok(!cutter({ bladeWidth: boxCutter.bodyWidth * 2 }));
  });

  test("honors custom build density on a box cutter", (): void => {
    const light = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypePackingTools.create({
          kind: "boxCutter",
          ...boxCutter,
          build: { density: 2, slant: 0.7 },
        }),
      ),
    ).model;
    const heavy = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypePackingTools.create({
          kind: "boxCutter",
          ...boxCutter,
          build: { density: 10, slant: 0.7 },
        }),
      ),
    ).model;
    assert.ok(heavy.masses.blade! > light.masses.blade!);
  });
});

test("the winding leaves its last turn on the tape hub and keeps the bore fixed", () => {
  const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypePackingTools.create({ kind: "packingTapeDispenser", ...packingTapeDispenser }),
  ));
  const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(publication, { tables: ["mesh"], sites: [] }));
  const cells = publication.model.parts.filter(({ name, id }) =>
    name === "roll" || id === "roll" || id.startsWith('["roll",'));
  assert.ok(cells.length > 0);
  // The full roll has a 55 mm radius, a 38 mm bore and a 122 mm support under it.
  for (const unwound of [0, 0.3, 0.5, 1, 0]) {
    let inner = Infinity;
    let outer = 0;
    for (const { id } of cells) {
      const { mesh } = requireArchetypeFixture(reader.read({
        type: "mesh", part: id, state: { unwound: [unwound] },
      }));
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const radius = Math.hypot(mesh.positions[i + 1]! - 0.177, mesh.positions[i + 2]!);
        inner = Math.min(inner, radius);
        outer = Math.max(outer, radius);
      }
    }
    assertNear(inner, 0.038, "bore");
    if (unwound === 0) assertNear(outer, 0.055, "full tape");
    else if (unwound === 1) assertNear(outer, 0.03885, "retained layer");
    else {
      const expected = Math.sqrt((1 - unwound) * 0.055 ** 2 + unwound * 0.038 ** 2);
      assert.ok(Math.abs(outer - expected) <= 0.01615 / 5000, `outside at ${unwound}`);
    }
  }
});

test("a tape dispenser cuts a row of points at half a pitch from each side", () => {
  const teeth = 7;
  const declaration = AutoMovieArchetypePackingTools.create({
    kind: "packingTapeDispenser", ...packingTapeDispenser, teeth,
  });
  const edge = prepareArchetype(declaration).site("cutterEdge");
  const crossed = crossedFaces(declaration);
  const { cutterDepth, rollWidth } = packingTapeDispenser;
  const z = edge.z - cutterDepth * AutoMovieArchetypePackingTools.DISPENSER_BUILD.tooth / 3;
  const through = (pitch: number) => {
    const x = rollWidth * (pitch / teeth - 0.5);
    return crossed(["cutter"], { x, y: edge.y - 0.01, z }, { x, y: edge.y + 0.01, z });
  };
  for (let i = 0; i < teeth; ++i) {
    assert.ok(through(i + 0.48) >= 2, `point ${i}`);
    assert.equal(through(i + 0.95), 0, `gullet ${i}`);
  }
  for (const count of [0, 2.5, 0x1_0000_0000]) {
    const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypePackingTools.create({
      kind: "packingTapeDispenser", ...packingTapeDispenser, teeth: count,
    }));
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, segments, value }) =>
      kind === "range" && segments.at(-1) === "teeth" && value === count));
  }
});
