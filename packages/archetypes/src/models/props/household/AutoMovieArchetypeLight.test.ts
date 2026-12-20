import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { LIGHT_INPUTS } from "../../../executable/cases/internal/LIGHT_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import {
  prepareStationery,
  stationerySite,
} from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeFireTorch } from "../equipment/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeLantern } from "../equipment/AutoMovieArchetypeLantern";
import { AutoMovieArchetypeCandle } from "./AutoMovieArchetypeCandle";
import { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";
import { AutoMovieArchetypePendantLamp } from "./AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";

/** The family that declares each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeLight.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  candle: (seed) =>
    AutoMovieArchetypeCandle.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 30,
          column: 5,
        },
        ...LIGHT_INPUTS.candle,
      },
      seed,
    ),
  fireTorch: (seed) =>
    AutoMovieArchetypeFireTorch.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 42,
          column: 5,
        },
        ...LIGHT_INPUTS.fireTorch,
      },
      seed,
    ),
  pendant: (seed) =>
    AutoMovieArchetypePendantLamp.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 54,
          column: 5,
        },
        ...LIGHT_INPUTS.pendant,
      },
      seed,
    ),
  tableLamp: (seed) =>
    AutoMovieArchetypeStandingLamp.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 66,
          column: 5,
        },
        ...LIGHT_INPUTS.tableLamp,
      },
      seed,
    ),
  floorLamp: (seed) =>
    AutoMovieArchetypeStandingLamp.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 78,
          column: 5,
        },
        ...LIGHT_INPUTS.floorLamp,
      },
      seed,
    ),
  lantern: (seed) =>
    AutoMovieArchetypeLantern.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 90,
          column: 5,
        },
        ...LIGHT_INPUTS.lantern,
      },
      seed,
    ),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeLight.KINDS,
      (kind, seed) =>
        AutoMovieArchetypeLight.create(
          {
            location: {
              file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
              line: 108,
              column: 9,
            },
            ...LIGHT_INPUTS[kind],
          },
          seed,
        ),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(
      AutoMovieArchetypeLight.BANDS,
      (kind, dimensions) =>
        AutoMovieArchetypeLight.create(
          {
            location: {
              file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
              line: 129,
              column: 9,
            },
            ...LIGHT_INPUTS[kind],
            ...dimensions,
          },
          1,
        ),
    ),
    [],
  );
});

test("refuses missing or nonpositive required measurements independently, naming each", (): void => {
  for (const kind of AutoMovieArchetypeLight.KINDS) {
    const declaration = OWN[kind](1);
    for (const field of Object.keys(LIGHT_INPUTS[kind])) {
      if (field === "kind") continue;
      for (const value of [undefined, 0]) {
        const invalid = compiler.model.compile({
          ...declaration,
          draw: {
            ...declaration.draw,
            fixed: { ...declaration.draw.fixed, [field]: value },
          },
        });
        assert.ok(
          !invalid.success &&
            invalid.errors.some(({ segments }) => segments.includes(field)),
          `${kind}.${field}=${String(value)}`,
        );
      }
    }
  }
});

test("refuses impossible fire-torch head and lantern fount or bail fits", (): void => {
  const overHead = compiler.model.compile(
    AutoMovieArchetypeFireTorch.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 169,
        column: 5,
      },
      ...LIGHT_INPUTS.fireTorch,
      headDiameter: LIGHT_INPUTS.fireTorch.length,
    }),
  );
  assert.ok(
    !overHead.success &&
      overHead.errors.some(({ segments }) => segments.includes("headDiameter")),
    "fire torch head must leave positive shaft length",
  );

  const overFount = compiler.model.compile(
    AutoMovieArchetypeLantern.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 185,
        column: 5,
      },
      ...LIGHT_INPUTS.lantern,
      fount: 0.25,
    }),
  );
  assert.ok(!overFount.success, "fount and globe must fit within overall height");

  const overWire = compiler.model.compile(
    AutoMovieArchetypeLantern.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 198,
        column: 5,
      },
      ...LIGHT_INPUTS.lantern,
      wire: 0.5,
    }),
  );
  assert.ok(
    !overWire.success &&
      overWire.errors.some(({ segments }) => segments.includes("wire")),
    "bail wire must fit within raised bail height",
  );
});

test("keeps the fire torch grip clear below the burning head and puts light at the top", (): void => {
  const torch = prepareStationery(
    AutoMovieArchetypeFireTorch.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 217,
        column: 5,
      },
      ...LIGHT_INPUTS.fireTorch,
    }),
  );
  const shaft = archetypeExtent(torch.reader, "y", ["shaft"]);
  const head = archetypeExtent(torch.reader, "y", ["head"]);
  const grip = stationerySite(torch.model, "grip");
  const light = stationerySite(torch.model, "light");
  const held: number =
    LIGHT_INPUTS.fireTorch.length - LIGHT_INPUTS.fireTorch.headDiameter;
  assert.ok(Math.abs(shaft.low) <= 1e-12, "shaft rests on Y zero");
  assert.ok(Math.abs(shaft.high - held) <= 1e-12, "shaft ends beneath head");
  assert.ok(Math.abs(head.low - shaft.high) <= 1e-12, "head starts at shaft top");
  assert.ok(
    Math.abs(head.high - LIGHT_INPUTS.fireTorch.length) <= 1e-12,
    "head reaches overall length",
  );
  assert.ok(
    Math.abs(grip.frame.translation.y - held / 2) <= 1e-12,
    "grip centres on clear shaft",
  );
  assert.ok(Math.abs((grip.length ?? 0) - held) <= 1e-12, "grip spans clear shaft");
  assert.ok(
    grip.frame.translation.y + (grip.length ?? 0) / 2 <= head.low + 1e-12,
    "grip stays clear of burning head",
  );
  assert.ok(
    Math.abs(light.frame.translation.y - LIGHT_INPUTS.fireTorch.length) <= 1e-12,
    "light socket sits at head top",
  );
  assert.ok(
    Math.abs(
      AutoMovieGeometryQuaternion.rotateVector(light.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }).y - 1,
    ) <= 1e-12,
    "light socket points upward",
  );
});

test("responds to authored lantern fount and wire dimensions and keeps contacts on their carriers", (): void => {
  const fount: number = 0.08;
  const wire: number = 0.005;
  const lantern = prepareStationery(
    AutoMovieArchetypeLantern.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 267,
        column: 5,
      },
      fount,
      wire,
    }),
  );
  const fountExtent = archetypeExtent(lantern.reader, "y", ["fount"]);
  const globeExtent = archetypeExtent(lantern.reader, "y", ["globe"]);
  const grip = stationerySite(lantern.model, "grip");
  const hook = stationerySite(lantern.model, "hook");
  const light = stationerySite(lantern.model, "light");
  const bailTop: number = 16 * 0.0254;
  assert.ok(Math.abs(fountExtent.high - fount) <= 1e-12, "fount uses authored height");
  assert.ok(Math.abs(globeExtent.low - fount) <= 1e-12, "globe sits on fount");
  assert.ok(Math.abs((grip.aperture ?? 0) - wire) <= 1e-12, "grip aperture uses authored wire");
  assert.ok(
    Math.abs(grip.frame.translation.y - (bailTop - wire / 2)) <= 1e-12,
    "grip centres on bail wire",
  );
  assert.ok(
    Math.abs(hook.frame.translation.y - grip.frame.translation.y) <= 1e-12,
    "hook shares bail centre",
  );
  assert.ok(Math.abs(light.frame.translation.y - fount) <= 1e-12, "burner light sits on fount");
});

test("keeps sourced floor-lamp shade mass and authored table-lamp and pendant masses", (): void => {
  const floor = prepareStationery(OWN.floorLamp(1));
  assert.ok(floor.model.properties !== null);
  assert.ok(Math.abs(floor.model.properties.mass - (3.06 + 0.49)) <= 1e-9);
  assert.ok(Math.abs((floor.model.masses.shade ?? 0) - 0.49) <= 1e-9);

  const table = prepareStationery(
    AutoMovieArchetypeStandingLamp.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 304,
        column: 5,
      },
      kind: "tableLamp",
      mass: 0.75,
    }),
  );
  assert.ok(table.model.properties !== null);
  assert.ok(Math.abs(table.model.properties.mass - 0.75) <= 1e-9);

  const pendant = prepareStationery(OWN.pendant(1));
  const light = stationerySite(pendant.model, "light");
  assert.ok(
    Math.abs(
      AutoMovieGeometryQuaternion.rotateVector(light.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }).y + 1,
    ) <= 1e-12,
    "pendant light points downward",
  );
});
