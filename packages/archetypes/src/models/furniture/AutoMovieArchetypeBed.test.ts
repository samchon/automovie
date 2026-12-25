import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPublication,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { FURNITURE_INPUTS } from "../../executable/cases/internal/FURNITURE_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindFaults } from "../../executable/cases/internal/inspectArchetypeKindFaults";
import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBed } from "./AutoMovieArchetypeBed";
import { AutoMovieArchetypeBunkBed } from "./AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeCrib } from "./AutoMovieArchetypeCrib";
import { AutoMovieArchetypeGurney } from "./AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHospitalBed } from "./AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypeMattress } from "./AutoMovieArchetypeMattress";
import { AutoMovieArchetypePlatformBed } from "./AutoMovieArchetypePlatformBed";

test("holds the raised rails and, once braked, the casters of a hospital bed", (): void => {
  const { rig } = OWN.hospital(1);
  assert.deepEqual(
    rig?.channels?.map(({ id }) => id),
    ["brake", "leftRailRelease", "rightRailRelease"],
  );
  const held = rig?.couplings?.map(({ id }) => id) ?? [];
  assert.deepEqual(held.slice(-2), ["leftRailDropCatch", "rightRailDropCatch"]);
  assert.equal(held.length, 2 * 4 + 2);
  assert.ok(compiler.model.compile(OWN.hospital(1)).success);
  assert.ok(compiler.model.compile(OWN.gurney(1)).success);
});

const { bed } = FURNITURE_INPUTS;

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeBed.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  single: (seed) =>
    AutoMovieArchetypePlatformBed.create(
      { kind: "single", ...bed.single },
      seed,
    ),
  double: (seed) =>
    AutoMovieArchetypePlatformBed.create(
      { kind: "double", ...bed.double },
      seed,
    ),
  mattress: (seed) =>
    AutoMovieArchetypeMattress.create(
      { ...bed.mattress },
      seed,
    ),
  hospital: (seed) =>
    AutoMovieArchetypeHospitalBed.create(
      { ...bed.hospital },
      seed,
    ),
  gurney: (seed) =>
    AutoMovieArchetypeGurney.create(
      { ...bed.gurney },
      seed,
    ),
  crib: (seed) =>
    AutoMovieArchetypeCrib.create(
      { ...bed.crib },
      seed,
    ),
  bunk: (seed) =>
    AutoMovieArchetypeBunkBed.create(
      { ...bed.bunk },
      seed,
    ),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeBed.KINDS,
      (kind, seed) =>
        AutoMovieArchetypeBed.create(
          { kind, ...bed[kind] },
          seed,
        ),
      OWN,
    ),
    [],
  );
});

test("names each kind's own family in the producer table", (): void => {
  const { PRODUCERS } = AutoMovieArchetypeBed;
  assert.equal(PRODUCERS.single, AutoMovieArchetypePlatformBed.create);
  assert.equal(PRODUCERS.double, AutoMovieArchetypePlatformBed.create);
  assert.equal(PRODUCERS.mattress, AutoMovieArchetypeMattress.create);
  assert.equal(PRODUCERS.hospital, AutoMovieArchetypeHospitalBed.create);
  assert.equal(PRODUCERS.gurney, AutoMovieArchetypeGurney.create);
  assert.equal(PRODUCERS.crib, AutoMovieArchetypeCrib.create);
  assert.equal(PRODUCERS.bunk, AutoMovieArchetypeBunkBed.create);
});

test("adds feet and lift grips to a platform bed only with a foot height", (): void => {
  const build = (feet: {
    footHeight?: number;
  }): IAutoMovieModelPublication.IRest =>
    requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeBed.create(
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
  const { mattressDensity, ...lengths } = AutoMovieArchetypeBed.BUILD.bunk;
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

test("reports every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindFaults(AutoMovieArchetypeBed.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeBed.create(
        {
          kind,
          ...bed[kind],
          ...dimensions,
        },
        1,
      ),
    ),
    [],
  );
});
