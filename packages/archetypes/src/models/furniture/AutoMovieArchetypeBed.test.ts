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

const FILE = "src/models/furniture/AutoMovieArchetypeBed.test.ts";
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
      { location: { file: FILE, line: 32, column: 5 }, kind: "single", ...bed.single },
      seed,
    ),
  double: (seed) =>
    AutoMovieArchetypePlatformBed.create(
      { location: { file: FILE, line: 37, column: 5 }, kind: "double", ...bed.double },
      seed,
    ),
  mattress: (seed) =>
    AutoMovieArchetypeMattress.create(
      { location: { file: FILE, line: 42, column: 5 }, ...bed.mattress },
      seed,
    ),
  hospital: (seed) =>
    AutoMovieArchetypeHospitalBed.create(
      { location: { file: FILE, line: 47, column: 5 }, ...bed.hospital },
      seed,
    ),
  gurney: (seed) =>
    AutoMovieArchetypeGurney.create(
      { location: { file: FILE, line: 52, column: 5 }, ...bed.gurney },
      seed,
    ),
  crib: (seed) =>
    AutoMovieArchetypeCrib.create(
      { location: { file: FILE, line: 57, column: 5 }, ...bed.crib },
      seed,
    ),
  bunk: (seed) =>
    AutoMovieArchetypeBunkBed.create(
      { location: { file: FILE, line: 62, column: 5 }, ...bed.bunk },
      seed,
    ),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeBed.KINDS,
      (kind, seed) =>
        AutoMovieArchetypeBed.create(
          { location: { file: FILE, line: 73, column: 9 }, kind, ...bed[kind] },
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
            location: { file: FILE, line: 89, column: 9 },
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
    "frontLeftLift",
    "frontRightLift",
    "rearLeftLift",
    "rearRightLift",
  ]);
  assert.equal(raised.dimensions.height, 0.5);
  assert.equal(flat.dimensions.height, 0.5);
});

test("reports every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindFaults(AutoMovieArchetypeBed.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeBed.create(
        {
          location: { file: FILE, line: 118, column: 7 },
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
