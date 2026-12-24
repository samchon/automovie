import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { TOOL_INPUTS } from "../../../executable/cases/internal/TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import {
  prepareStationery,
  stationerySite,
} from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeFork } from "./AutoMovieArchetypeFork";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const LOCATION = {
  file: "src/models/props/household/AutoMovieArchetypeFork.test.ts",
  line: 17,
  column: 1,
} as const;

/** IKEA's DRAGON fork, and a carving fork and a cake fork of authored sizes. */
const FORKS: readonly AutoMovieArchetypeFork.IParams[] = [
  { ...TOOL_INPUTS.fork, location: LOCATION },
  {
    location: LOCATION,
    length: 0.28,
    blade: 0.1,
    bladeWidth: 0.022,
    gripDiameter: 0.014,
    mass: 0.12,
    tines: 2,
    tineLength: 0.09,
    sheet: 0.003,
  },
  {
    location: LOCATION,
    length: 0.15,
    blade: 0.035,
    bladeWidth: 0.02,
    gripDiameter: 0.007,
    mass: 0.025,
    tines: 3,
  },
];

describe("AutoMovieArchetypeFork", (): void => {
  test("cuts the stated tines apart and joins them by the bridge", (): void => {
    for (const params of FORKS) {
      const { model } = prepareStationery(AutoMovieArchetypeFork.create(params));
      const count = crossedFaces(AutoMovieArchetypeFork.create(params));
      const { length, tineLength, bladeWidth, blade } = model.dimensions;
      const tines: number = params.tines ?? 4;
      // Tines and gaps share the width in equal strips. Each strip is crossed
      // beside its middle, where the two prisms a tine is built of meet.
      const strips: number = 2 * tines - 1;
      for (let strip = 0; strip < strips; ++strip) {
        const at = {
          x: ((strip + 0.3) / strips - 0.5) * bladeWidth!,
          y: length! - 0.5 * tineLength!,
        };
        assert.equal(
          count(["tines"], { ...at, z: -0.02 }, { ...at, z: 0.02 }),
          strip % 2 === 0 ? 2 : 0,
          `strip ${strip} of ${tines} tines and their gaps`,
        );
      }
      assert.ok(tineLength! < blade!);
      // The bridge is whole, whatever cells it is built of.
      const bridge: number = length! - 0.5 * (blade! + tineLength!);
      for (const share of [-0.3, 0, 0.3])
        assert.ok(
          count(
            ["tines"],
            { x: share * bladeWidth!, y: bridge, z: -0.02 },
            { x: share * bladeWidth!, y: bridge, z: 0.02 },
          ) >= 2,
          `${tines} tines stand on one bridge at ${share}`,
        );
    }
  });

  test("takes every author's size, the tines ending the length", (): void => {
    for (const params of FORKS) {
      const { model, reader } = prepareStationery(AutoMovieArchetypeFork.create(params));
      const { length, blade, bladeWidth, gripDiameter, sheet, mass } = model.dimensions;
      for (const [name, value] of Object.entries(params))
        if (typeof value === "number" && name !== "tines")
          assert.equal(model.dimensions[name], value, name);
      const plate = archetypeExtent(reader, "y", ["tines"]);
      assert.ok(Math.abs(plate.high - length!) <= 1e-9);
      assert.ok(Math.abs(plate.size - blade!) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(reader, "x", ["tines"]).size - bladeWidth!) <= 1e-9);
      assert.ok(Math.abs(archetypeExtent(reader, "z", ["tines"]).size - sheet!) <= 1e-9);
      assert.ok(Math.abs(model.properties!.mass - mass!) <= 1e-9);
      const grip = stationerySite(model, "grip");
      assert.equal(grip.grip, "precision");
      assert.equal(grip.aperture, gripDiameter);
      assert.ok(Math.abs(stationerySite(model, "face").frame.translation.y - length!) <= 1e-9);
    }
  });

  test("reports tines as long as the plate and a plate as long as the fork", (): void => {
    const [, carving] = FORKS;
    for (const [change, dimension] of [
      [{ tineLength: 0.1 }, "tineLength"],
      [{ blade: 0.28 }, "blade"],
      [{ sheet: 0 }, "sheet"],
    ] as const) {
      const faulty = compiler.model.compile(
        AutoMovieArchetypeFork.create({ ...carving!, ...change }),
      );
      assert.ok(
        requireDrawnFaults(faulty).some(({ segments }) => segments.includes(dimension)),

        dimension,
      );
    }
  });
});
