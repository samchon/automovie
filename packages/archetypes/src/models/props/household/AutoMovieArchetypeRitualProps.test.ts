import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRitualProps } from "./AutoMovieArchetypeRitualProps";

const { meditationCushion, prayerMat, incenseStick, incenseBurner } =
  AutoMovieArchetypeRitualProps.REFERENCE;
type Changes = Partial<Record<AutoMovieArchetypeRitualProps.Dimension, number>>;

const cushion = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "meditationCushion",
    ...meditationCushion,
    ...changes,
  });

const mat = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "prayerMat",
    ...prayerMat,
    ...changes,
  });

const stick = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "incenseStick",
    ...incenseStick,
    ...changes,
  });

const burner = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "incenseBurner",
    ...incenseBurner,
    ...changes,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeRitualProps", (): void => {
  test("builds each prop from its reference layout", (): void => {
    assert.ok(compiles(cushion()));
    assert.ok(compiles(mat()));
    assert.ok(compiles(stick()));
    assert.ok(compiles(burner()));
  });

  test("reports a dimension of another prop", (): void => {
    assert.ok(!compiles(cushion({ thickness: prayerMat.thickness })));
    assert.ok(!compiles(mat({ diameter: meditationCushion.diameter })));
    assert.ok(!compiles(stick({ ashDepth: incenseBurner.ashDepth })));
    assert.ok(!compiles(burner({ bareLength: incenseStick.bareLength })));
  });

  test("reports ash above the bowl's rim", (): void => {
    assert.ok(!compiles(burner({ ashDepth: incenseBurner.height })));
  });

  test("publishes cushion squeeze yields and honors custom cushion build", (): void => {
    const squeeze = {
      type: "squeeze",
      area: 0.08,
      readings: [
        { load: 100, depth: 0.015 },
        { load: 300, depth: 0.03 },
      ],
      greatest: 0.04,
      source: "Authored for this test.",
    } as const;
    const rigid = requireArchetypeFixture(compiler.model.compile(cushion()));
    assert.deepEqual(
      requireArchetypeFixture(compiler.model.product(rigid, { type: "yields" })),
      {},
    );
    const custom = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeRitualProps.create({
          kind: "meditationCushion",
          ...meditationCushion,
          squeeze,
          build: {
            panel: [
              { at: 0, radius: 0.65 },
              { at: 0.05, radius: 0.87 },
            ],
          },
        }),
      ),
    );
    assert.deepEqual(
      requireArchetypeFixture(compiler.model.product(custom, { type: "yields" })),
      Object.fromEntries(
        publishedParts({ compiler, publication: custom }, "body").map((id) => [id, squeeze]),
      ),
    );
    assert.ok(
      Math.abs(custom.model.dimensions.faceDiameter! - 0.65 * meditationCushion.diameter) <= 1e-9,
    );
  });
});
