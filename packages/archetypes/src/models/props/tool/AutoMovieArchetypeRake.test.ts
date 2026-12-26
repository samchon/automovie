import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeRake } from "./AutoMovieArchetypeRake";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const SPEC = { length: 1.52, width: 0.36, mass: 1.25 } as const;

function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  assert.ok(
    AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12,
    `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function build(
  params:
    | Omit<AutoMovieArchetypeRake.INamedParams, "location">
    | Omit<AutoMovieArchetypeRake.IFormedParams, "location">,
) {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeRake.create({ ...params }),
    ),
  );
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { model, reader };
}

describe("AutoMovieArchetypeRake", (): void => {
  test("admits authored length, head width and mass and reports nonpositive or too-short inputs", (): void => {
    for (const [length, width, mass] of [
      [1.4, 0.3, 0.9],
      [1.52, 0.36, 1.25],
      [1.65, 0.42, 1.6],
    ] as const) {
      const { model: rake, reader } = build({ kind: "rake", length, width, mass });
      assert.ok(Math.abs(archetypeExtent(reader, "y").high - length) <= 1e-12);
      assert.ok(
        Math.abs(archetypeExtent(reader, "x", ["head"]).size - width) <= 1e-12,
      );
      assert.ok(Math.abs(rake.properties!.mass - mass) <= 1e-12);
    }
    for (const [bad, field] of [
      [{ ...SPEC, length: 0.03 }, "length"],
      [{ ...SPEC, width: 0 }, "width"],
      [{ ...SPEC, mass: 0 }, "mass"],
      [{ ...SPEC, kind: "hoe" as const, length: 0.1 }, "length"],
    ] as const) {
      const faulty = compiler.model.compile(
        AutoMovieArchetypeRake.create({ kind: "rake", ...bad }),
      );
      const faults = requireDrawnFaults(faulty, `${field}`);
      assert.ok(
        faults.some(({ segments }) => segments.includes(field)),
        `names ${field}`,
      );
    }
  });

  test("works the ground with the tines' far line along +Z across the head's width", (): void => {
    const { model: rake, reader } = build({ kind: "rake", ...SPEC });
    const face = rake.affordances.find(({ id }) => id === "face")!;
    assert.ok(
      Math.abs(
        face.frame.translation.z - archetypeExtent(reader, "z", ["tines"]).high,
      ) <= 1e-12,
      "at the tines' far line",
    );
    near(
      AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 0, y: 0, z: 1 },
      "out along +Z",
    );
    near(
      AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
      { x: 0, y: 1, z: 0 },
      "+X up",
    );
    assert.ok(
      face.width !== undefined &&
        Math.abs(face.width - archetypeExtent(reader, "x", ["head"]).size) <=
          1e-12,
      "across the head",
    );
  });

  test("holds the handle above the head in two hands round its own thickness", (): void => {
    for (const kind of ["rake", "hoe"] as const) {
      const { model: rake, reader } = build({ kind, ...SPEC });
      const shaft = rake.affordances.find(({ id }) => id === "grip")!;
      const handle = archetypeExtent(reader, "y", ["handle"]);
      assert.ok(
        shaft.aperture !== undefined &&
          Math.abs(
            shaft.aperture - archetypeExtent(reader, "x", ["handle"]).size,
          ) <= 1e-12,
        `${kind} round the handle`,
      );
      assert.ok(
        shaft.length !== undefined &&
          Math.abs(shaft.length - handle.size) <= 1e-12,
        `${kind} the handle above the head`,
      );
      assert.ok(
        Math.abs(handle.low - archetypeExtent(reader, "y", ["head"]).high) <=
          1e-12,
        `${kind} from the head's top`,
      );
    }
  });

  test("stands a hoe on its blade's lower edge, the blade reaching below the head and topping out with it", (): void => {
    const { reader } = build({ kind: "hoe", ...SPEC });
    const head = archetypeExtent(reader, "y", ["head"]);
    const blade = archetypeExtent(reader, "y", ["tines"]);
    assert.ok(
      Math.abs(archetypeExtent(reader, "y").low) <= 1e-12 &&
        Math.abs(blade.low) <= 1e-12,
      "the blade's edge on the ground",
    );
    assert.ok(head.low > blade.low, "the head stands above the ground");
    assert.ok(
      Math.abs(blade.high - head.high) <= 1e-12,
      "the blade tops out with the head",
    );
  });

  test("parts a rake's tines with open gaps, as many as stated", (): void => {
    for (const [params, tines] of [
      [{ kind: "rake", ...SPEC }, 14],
      [OWN_LONG_TOOL_INPUTS.rake, 20],
    ] as const) {
      const rake = AutoMovieArchetypeRake.create(params);
      const { width, headSize, reach, thickness } = prepareStationery(rake).model.dimensions;
      const crossed = crossedFaces(rake);
      /** Straight down through the comb, a number of tine widths from its left. */
      const down = (from: number): number => {
        const at = {
          x: (from / (tines + 3 * (tines - 1)) - 0.5) * width!,
          z: 0.5 * headSize! + 0.5 * reach!,
        };
        return crossed(["tines"], { ...at, y: 2 * thickness! }, { ...at, y: -thickness! });
      };
      // Beside a tine's middle, where the two prisms it is built of meet.
      for (let tine = 0; tine < tines; ++tine) {
        assert.equal(down(4 * tine + 0.3), 2, `tine ${tine}`);
        if (tine + 1 < tines) assert.equal(down(4 * tine + 2.5), 0, `gap ${tine}`);
      }
    }
  });

  test("builds each tool at its author's sizes, steel ahead of an ash handle, the edge its reach before the head", (): void => {
    for (const params of [OWN_LONG_TOOL_INPUTS.rake, OWN_LONG_TOOL_INPUTS.hoe]) {
      const { model, reader } = prepareStationery(AutoMovieArchetypeRake.create(params));
      const same = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-9, `${params.kind} ${label}: ${actual}, not ${expected}`);
      const front: number = 0.5 * params.headSize;
      const work = archetypeExtent(reader, "z", ["tines"]);
      const edge = stationerySite(model, "face").frame.translation;
      same(work.high, front + params.reach, "reach");
      same(edge.z, front + params.reach, "edge");
      same(edge.y, params.kind === "hoe" ? 0 : 0.5 * params.thickness, "edge's height");
      same(archetypeExtent(reader, "y").low, 0, "on the ground");
      same(archetypeExtent(reader, "y").high, params.length, "length");
      same(archetypeExtent(reader, "x", ["head"]).size, params.width, "width");
      same(archetypeExtent(reader, "x", ["handle"]).size, params.handleDiameter, "handle");
      same(
        archetypeExtent(reader, "y", ["head"]).high,
        params.kind === "hoe" ? params.bladeHeight : params.headSize,
        "the head's top",
      );
      const { head, handle } = model.masses;
      // The comb is several prisms, each with a mass of its own.
      same(Object.values(model.masses).reduce((sum, mass) => sum + mass, 0), params.mass, "mass");
      assert.ok(
        head! / params.headSize ** 2 / params.width >
          (5 * handle!) / (params.handleDiameter ** 2 * params.length),
        "the head is denser than the handle",
      );
    }
  });

  test("reports tines thicker than their bar and a blade above its head", (): void => {
    assertArchetypeFault(
      AutoMovieArchetypeRake.create({ ...OWN_LONG_TOOL_INPUTS.rake, thickness: 0.04 }),
      "The tines are set in the head bar.",
    );
    assertArchetypeFault(
      AutoMovieArchetypeRake.create({ ...OWN_LONG_TOOL_INPUTS.hoe, bladeHeight: 0.015 }),
      "The blade reaches below its head.",
    );
  });

  test("builds a tool with no name here from its head, and reports a size it leaves out or has no part for", (): void => {
    // A wide pusher whose blade reaches the ground.
    const sizes = {
      length: 1.3, width: 0.7, headSize: 0.04, reach: 0.05, thickness: 0.004,
      bladeHeight: 0.3, handleDiameter: 0.035, mass: 2.2,
    } as const;
    const form = { name: "a snow pusher", head: "blade" } as const;
    const { model, reader } = build({ form, ...sizes });
    assert.equal(model.id, "ground-tool");
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["tines"]).size - sizes.width) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["head"]).high - sizes.bladeHeight) <= 1e-9);
    const { reach: _reach, ...rest } = sizes;
    assertArchetypeFault(
      AutoMovieArchetypeRake.create({ form, ...rest }),
      "a snow pusher has a stated reach.",
    );
    requireDrawnFaults(
      compiler.model.compile(
        AutoMovieArchetypeRake.create({ kind: "rake", ...SPEC, bladeHeight: 0.2 }),
      ),
      "tines have no blade",
    );
  });

  test("spaces a rake's tines according to tineGap", (): void => {
    const tines = 10;
    const tineGap = 2;
    const rake = AutoMovieArchetypeRake.create({
      kind: "rake",
      ...SPEC,
      tines,
      tineGap,
    });
    const { width, headSize, reach, thickness } = prepareStationery(rake).model.dimensions;
    const crossed = crossedFaces(rake);
    const units = tines + tineGap * (tines - 1);
    const down = (from: number): number => {
      const at = {
        x: (from / units - 0.5) * width!,
        z: 0.5 * headSize! + 0.5 * reach!,
      };
      return crossed(["tines"], { ...at, y: 2 * thickness! }, { ...at, y: -thickness! });
    };
    assert.equal(down(0.3), 2, "first tine");
    assert.equal(down(2.0), 0, "first gap");
    assert.equal(down(3.3), 2, "second tine");
  });
});
