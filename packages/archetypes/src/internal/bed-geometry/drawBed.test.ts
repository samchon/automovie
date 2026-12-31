import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { FURNITURE_INPUTS } from "../../executable/cases/internal/FURNITURE_INPUTS";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeBunkBed } from "../../models/furniture/AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeGurney } from "../../models/furniture/AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHospitalBed } from "../../models/furniture/AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypePlatformBed } from "../../models/furniture/AutoMovieArchetypePlatformBed";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

const { bed } = FURNITURE_INPUTS;

test("holds the raised rails and, once braked, the casters of a hospital bed", (): void => {
  const { rig } = AutoMovieArchetypeHospitalBed.create({ ...bed.hospital }, 1);
  assert.deepEqual(
    rig?.channels?.map(({ id }) => id),
    ["brake", "leftRailRelease", "rightRailRelease"],
  );
  const held = rig?.couplings?.map(({ id }) => id) ?? [];
  assert.equal(held[0], "liftStageGear");
  assert.deepEqual(held.slice(-2), ["leftRailDropCatch", "rightRailDropCatch"]);
  assert.equal(held.length, 1 + 2 * 4 + 2);
  assert.ok(archetypeFamilyCompiler.model.compile(AutoMovieArchetypeHospitalBed.create({ ...bed.hospital }, 1)).success);
  assert.ok(archetypeFamilyCompiler.model.compile(AutoMovieArchetypeGurney.create({ ...bed.gurney }, 1)).success);
});

test("adds feet and lift grips to a platform bed only with a foot height", (): void => {
  const build = (feet: {
    footHeight?: number;
  }): IAutoMovieModelPublication.IRest =>
    requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypePlatformBed.create(
          {
            kind: "double",
            ...bed.double,
            height: 0.5,
            ...feet,
          },
          1,
        ),
      ),
    ).model;
  const flat = build({});
  const raised = build({ footHeight: 0.12 });
  const ids = (model: IAutoMovieModelPublication.IRest): string[] =>
    model.affordances.map(({ id }) => id);
  assert.deepEqual(ids(flat), ["top", "leftSide", "rightSide"]);
  assert.deepEqual(ids(raised), [
    ...ids(flat),
    "frontLeftGrip",
    "frontRightGrip",
    "rearLeftGrip",
    "rearRightGrip",
  ]);
  assert.equal(raised.dimensions.height, 0.5);
  assert.equal(flat.dimensions.height, 0.5);
});

test("builds a bunk bed for a doll's house one tenth as large in every part", (): void => {
  const { mattressDensity, ...lengths } = AutoMovieArchetypeBunkBed.BUILD;
  const build = (scale: number) =>
    prepareArchetype(
      AutoMovieArchetypeBunkBed.create({
        sizes: "specimen",
        width: 0.9 * scale,
        length: 2 * scale,
        overallLength: 2.06 * scale,
        overallWidth: 0.97 * scale,
        height: 1.57 * scale,
        gap: 0.91 * scale,
        clearance: 0.2 * scale,
        thickness: 0.15 * scale,
        // The same materials, so the weight goes with the volume.
        mass: 55 * scale ** 3,
        build: {
          mattressDensity,
          post: lengths.post * scale,
          bar: lengths.bar * scale,
          base: lengths.base * scale,
          guardMattress: lengths.guardMattress * scale,
          guardRise: lengths.guardRise * scale,
          guardGap: lengths.guardGap * scale,
          rung: lengths.rung * scale,
          rungSpacing: lengths.rungSpacing * scale,
          gripSide: lengths.gripSide * scale,
          gripEnd: lengths.gripEnd * scale,
        },
      }),
    );
  const whole = build(1);
  const tenth = build(0.1);
  const ids = whole.model.parts.map(({ id }) => id);
  assert.deepEqual(tenth.model.parts.map(({ id }) => id), ids);
  for (const id of ids)
    for (const axis of ["x", "y", "z"] as const) {
      const large = archetypeExtent(whole.reader, axis, [id]);
      const small = archetypeExtent(tenth.reader, axis, [id]);
      for (const end of ["low", "high"] as const)
        assert.ok(
          Math.abs(small[end] - 0.1 * large[end]) <= 1e-6,
          `${id} ${axis} ${end}: ${small[end]} against ${0.1 * large[end]}`,
        );
    }
});
