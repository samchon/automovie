import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { OTHER_KIND_REASON } from "../../../executable/cases/internal/OTHER_KIND_REASON";
import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { prepareDrawnSurface } from "../../../internal/test/archetypes/prepareDrawnSurface";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeRake } from "./AutoMovieArchetypeRake";

describe("AutoMovieArchetypeRake", (): void => {
  test("reports a tool shorter than its own head", (): void => {
    for (const params of [
      { ...OWN_LONG_TOOL_INPUTS.rake, length: 0.02 },
      { ...OWN_LONG_TOOL_INPUTS.hoe, length: 0.1 },
    ]) {
      const faults = requireDrawnFaults(
        archetypeFamilyCompiler.model.compile(AutoMovieArchetypeRake.create(params)),
        params.kind,
      );
      assert.ok(faults.some(({ segments }) => segments.includes("length")), params.kind);
    }
  });

  test("works the ground its reach before the head, steel ahead of an ash handle held above it", (): void => {
    for (const params of [OWN_LONG_TOOL_INPUTS.rake, OWN_LONG_TOOL_INPUTS.hoe]) {
      const { model, reader } = prepareStationery(AutoMovieArchetypeRake.create(params));
      const same = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-9, `${params.kind} ${label}: ${actual}, not ${expected}`);
      const face = stationerySite(model, "face");
      const reach: number = 0.5 * params.headSize + params.reach;
      same(archetypeExtent(reader, "z", ["tines"]).high, reach, "reach");
      same(face.frame.translation.z, reach, "edge");
      same(face.frame.translation.y, params.kind === "hoe" ? 0 : 0.5 * params.thickness, "edge's height");
      const up = AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 1, y: 0, z: 0 });
      same(AutoMovieGeometryVector3.distance(up, { x: 0, y: 1, z: 0 }), 0, "the face's +X up");
      const top: number = params.kind === "hoe" ? params.bladeHeight : params.headSize;
      same(archetypeExtent(reader, "y", ["head"]).high, top, "the head's top");
      if (params.kind === "hoe") same(archetypeExtent(reader, "y", ["tines"]).high, top, "the blade's top");
      const shaft = stationerySite(model, "grip");
      same(shaft.aperture!, params.handleDiameter, "two hands round the handle");
      same(shaft.length!, params.length - top, "above the head");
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

  test("parts a rake's tines with open gaps, as many and as wide as stated", (): void => {
    const [tines, tineGap] = [10, 2];
    const params = { ...OWN_LONG_TOOL_INPUTS.rake, tines, tineGap };
    const crossed = crossedFaces(AutoMovieArchetypeRake.create(params));
    /** Straight down through the comb, a number of tine widths from its left. */
    const down = (from: number): number => {
      const at = {
        x: (from / (tines + tineGap * (tines - 1)) - 0.5) * params.width,
        z: 0.5 * params.headSize + 0.5 * params.reach,
      };
      return crossed(["tines"], { ...at, y: 2 * params.thickness }, { ...at, y: -params.thickness });
    };
    // Beside a tine's middle, where the two prisms it is built of meet.
    for (let tine = 0; tine < tines; ++tine) {
      assert.equal(down(3 * tine + 0.3), 2, `tine ${tine}`);
      if (tine + 1 < tines) assert.equal(down(3 * tine + 2), 0, `gap ${tine}`);
    }
  });

  test("draws seven narrowed tips on 75 mm centres at the working edge", (): void => {
    const params = { ...OWN_LONG_TOOL_INPUTS.rake, width: 0.48, tines: 7, tineGap: 1.5 };
    const { distance } = prepareDrawnSurface(
      AutoMovieArchetypeRake.create({ ...params, detail: "high" }),
    );
    // Seven 30 mm roots and six 45 mm spaces span the 480 mm head.
    const edge = (x: number) => distance({ x, y: 0.003, z: 0.0725 });
    for (const x of [-0.225, -0.15, -0.075, 0, 0.075, 0.15, 0.225]) {
      assert.ok(edge(x) <= 1e-7, `tip at ${x}`);
      assert.ok(edge(x - 0.01) > 0.003, `left shoulder at ${x}`);
      assert.ok(edge(x + 0.01) > 0.003, `right shoulder at ${x}`);
    }
    for (const x of [-0.1875, -0.1125, -0.0375, 0.0375, 0.1125, 0.1875])
      assert.ok(edge(x) > 0.0225, `gap at ${x}`);
  });

  test("reports the stated tine count only on a comb", (): void => {
    for (const tines of [1, 2.5, 0x1_0000_0000]) {
      const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeRake.create({
        ...OWN_LONG_TOOL_INPUTS.rake, tines, detail: "high",
      }));
      assert.ok(!result.success);
      assert.ok(result.errors.some(({ segments, value }) =>
        segments.at(-1) === "tines" && value === tines), JSON.stringify(result.errors));
    }
    const { model } = prepareStationery(AutoMovieArchetypeRake.create({
      ...OWN_LONG_TOOL_INPUTS.hoe, tines: 1, detail: "high",
    }));
    assert.equal(stationerySite(model, "face").width, OWN_LONG_TOOL_INPUTS.hoe.width);
  });

  test("builds a tool with no name here from its head, and reports a size it leaves out or has no part for", (): void => {
    // A wide pusher whose blade reaches the ground.
    const sizes = {
      length: 1.3, width: 0.7, headSize: 0.04, reach: 0.05, thickness: 0.004,
      bladeHeight: 0.3, handleDiameter: 0.035, mass: 2.2,
    } as const;
    const form = { name: "a snow pusher", head: "blade" } as const;
    const { model, reader } = prepareStationery(AutoMovieArchetypeRake.create({ form, ...sizes }));
    assert.equal(model.id, "ground-tool");
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["tines"]).size - sizes.width) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["head"]).high - sizes.bladeHeight) <= 1e-9);
    const { reach: _reach, ...rest } = sizes;
    assertArchetypeFault(
      AutoMovieArchetypeRake.create({ form, ...rest }),
      "a snow pusher has a stated reach.",
    );
    assertArchetypeFault(
      AutoMovieArchetypeRake.create({ ...OWN_LONG_TOOL_INPUTS.rake, bladeHeight: 0.2 }),
      OTHER_KIND_REASON,
    );
  });
});
