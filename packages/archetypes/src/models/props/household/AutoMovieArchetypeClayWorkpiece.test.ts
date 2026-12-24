import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeClayWorkpiece } from "./AutoMovieArchetypeClayWorkpiece";

const FILE = "src/models/props/household/AutoMovieArchetypeClayWorkpiece.test.ts";
const STAGES = ["mound", "opened", "cylinder", "vessel"] as const;

const clay = (
  kind: AutoMovieArchetypeClayWorkpiece.Kind,
  changes: Partial<
    Record<AutoMovieArchetypeClayWorkpiece.Dimension, number>
  > = {},
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeClayWorkpiece.create({
    location: { file: FILE, line: 17, column: 3 },
    kind,
    ...AutoMovieArchetypeClayWorkpiece.REFERENCE[kind],
    ...changes,
  });

/** What must agree between two stages before one is worked into the other. */
const layout = (kind: AutoMovieArchetypeClayWorkpiece.Kind) => {
  const result = compiler.model.compile(clay(kind));
  assert.ok(result.success);
  return {
    parts: result.value.model.parts.map(({ id, geometry }) => ({
      id,
      vertices:
        geometry.type === "mesh" ? geometry.mesh.positions.length : null,
      indices: geometry.type === "mesh" ? geometry.mesh.indices : null,
    })),
    sites: result.value.model.affordances.map(({ id }) => id),
  };
};

describe("AutoMovieArchetypeClayWorkpiece", (): void => {
  test("lays out every stage alike, so one is worked into the next", (): void => {
    const [first, ...later] = STAGES.map(layout);
    for (const stage of later) assert.deepEqual(stage, first);
  });

  test("works one lump through its later stages, the hands going along", (): void => {
    const later = STAGES.slice(1).map((kind) => ({
      ...AutoMovieArchetypeClayWorkpiece.REFERENCE[kind],
      kind,
    }));
    const lump = AutoMovieArchetypeClayWorkpiece.create({
      kind: "mound",
      ...AutoMovieArchetypeClayWorkpiece.REFERENCE.mound,
      later,
    });
    assert.deepEqual(lump.rig?.channels?.[0]?.range, { least: 0, most: 3 });
    assert.deepEqual(
      lump.formings?.map(({ part, rows }) => [part, rows.map(({ at }) => at)]),
      [
        ["floor", [0, 1, 2, 3]],
        ["wall", [0, 1, 2, 3]],
      ],
    );
    assert.ok(compiler.model.compile(lump).success);
    assert.equal(clay("mound").formings, undefined);
  });

  test("reports a mouth as wide as the rim", (): void => {
    assert.ok(
      !compiler.model.compile(clay("vessel", { mouthDiameter: 0.12 })).success,
    );
  });
});
