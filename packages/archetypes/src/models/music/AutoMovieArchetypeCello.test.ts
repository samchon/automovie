import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeCello } from "./AutoMovieArchetypeCello";

const { REFERENCE } = AutoMovieArchetypeCello;

const instrument = (
  kind: AutoMovieArchetypeCello.Kind,
  dimensions: Partial<Record<AutoMovieArchetypeCello.Dimension, number>>,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeCello.create({
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeCello", (): void => {
  test("builds the cello and the bow from their reference layouts", (): void => {
    for (const kind of ["cello", "bow"] as const)
      assert.ok(compiles(instrument(kind, REFERENCE[kind])), kind);
  });

  test("reports the measures of the other kind", (): void => {
    assert.ok(!compiles(instrument("cello", REFERENCE.bow)));
  });

  test("reports a waist wider than the upper bout", (): void => {
    const cello = { ...REFERENCE.cello, waist: 0.4 };
    assert.ok(!compiles(instrument("cello", cello)));
  });
});

for (const [neckLength, seed] of [
  [0.275, 7],
  [0.3, 17],
] as const)
  test(`neck follows the stopped string at two neck lengths (${neckLength})`, () => {
    const params = { ...REFERENCE.cello, kind: "cello", neckLength } as const;
    const low = AutoMovieArchetypeCello.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeCello.create(params, seed));
    const high = AutoMovieArchetypeCello.create({ ...params, detail: "high" }, seed);
    assertArchetypeDetail(low, high, [{ string2Peg: [90], string3Peg: [-180] }]);
    const { dimensions, parts } = prepareArchetype(high).model;
    const geometry = parts.find(({ id }) => id === "neck")!.geometry;
    assert.ok(geometry.type === "mesh");
    const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 1);
    const span: number = Math.max(...values) - Math.min(...values);
    assert.ok(Math.abs(span - (dimensions.neckLength!)) <= 1e-12);
  });

for (const [frogLength, stickDiameter] of [
  [0.055, 0.009],
  [0.05775, 0.01],
] as const)
  test(`bow button fits the stick throughout its turn (${frogLength})`, () => {
    const params = { ...REFERENCE.bow, kind: "bow", frogLength, stickDiameter } as const;
    const low = AutoMovieArchetypeCello.create({ ...params, detail: "low" });
    const high = AutoMovieArchetypeCello.create({ ...params, detail: "high" });
    assert.deepEqual(low, AutoMovieArchetypeCello.create(params));
    const { screw, screwRadius } = AutoMovieArchetypeCello.BOW_BUILD;
    assertArchetypeDetail(low, high, [
      { screwTurn: [-screw.turn] }, { screwTurn: [90] }, { screwTurn: [screw.turn] },
    ]);
    const geometry = prepareArchetype(high).model.parts.find(({ id }) => id === "screw")!.geometry;
    assert.ok(geometry.type === "mesh");
    const points = geometry.mesh.positions;
    const y = points.filter((_, i) => i % 3 === 1);
    const x = points.filter((_, i) => i % 3 === 0);
    assert.equal(Math.min(...y), 0);
    assert.ok(Math.abs(Math.max(...y) - frogLength * screw.length) <= 1e-12);
    assert.ok(Math.abs(Math.max(...x) - stickDiameter * screwRadius) <= 1e-12);
  });
