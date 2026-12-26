import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { WATERCRAFT_INPUTS } from "../../../executable/cases/internal/WATERCRAFT_INPUTS";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe } from "./AutoMovieArchetypeCanoe";
import { AutoMovieArchetypePullingBoat } from "./AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat } from "./AutoMovieArchetypeRowboat";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

describe("AutoMovieArchetypeBoat forms", (): void => {
  test("a rowboat selects the rowboat kind and satisfies the shared model laws", (): void => {
    const direct = compiler.model.compile(
      AutoMovieArchetypeBoat.create(
        {
          kind: "rowboat",
          id: "boat",
          measurements: WATERCRAFT_INPUTS.boatMeasurements,
        },
        7,
      ),
    );
    const wrapped = compiler.model.compile(
      AutoMovieArchetypeRowboat.create(
        {
          id: "boat",
          measurements: WATERCRAFT_INPUTS.boatMeasurements,
        },
        7,
      ),
    );
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.model.id, "boat");
    assert.deepEqual(wrapped.value.model.parts, direct.value.model.parts);
    assert.deepEqual(
      wrapped.value.model.dimensions,
      direct.value.model.dimensions,
    );
    assert.deepEqual(inspectArchetypeModel(compiler, wrapped.value), []);
    const faulty = compiler.model.compile(
      AutoMovieArchetypeRowboat.create({
        model: "whitehall17",
        draft: -1,
      }),
    );
    requireDrawnFaults(faulty);
  });

  test("a canoe selects the canoe kind and reports a nonpositive reach", (): void => {
    const direct = compiler.model.compile(
      AutoMovieArchetypeBoat.create({ kind: "canoe", id: "canoe" }, 7),
    );
    const wrapped = compiler.model.compile(
      AutoMovieArchetypeCanoe.create({ id: "canoe" }, 7),
    );
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.model.id, "canoe");
    assert.deepEqual(wrapped.value.model.parts, direct.value.model.parts);
    assert.deepEqual(
      wrapped.value.model.dimensions,
      direct.value.model.dimensions,
    );
    assert.deepEqual(inspectArchetypeModel(compiler, wrapped.value), []);
    const faulty = compiler.model.compile(
      AutoMovieArchetypeCanoe.create({ seatHeight: -1 }),
    );
    requireDrawnFaults(faulty);
  });

  test("a canoe selects its mass from the stated layup", (): void => {
    const glass = compiler.model.compile(
      AutoMovieArchetypeCanoe.create(
        { model: "prospector16", layup: "fiberglass" },
        7,
      ),
    );
    const light = compiler.model.compile(
      AutoMovieArchetypeCanoe.create(
        { model: "prospector16", layup: "aramidLite" },
        7,
      ),
    );
    assert.ok(glass.success && light.success);
    assert.ok(light.value.model.properties!.mass < glass.value.model.properties!.mass);
  });

  test("a pulling boat selects the launch kind and reports a nonpositive length", (): void => {
    const direct = compiler.model.compile(
      AutoMovieArchetypeBoat.create(
        { kind: "launch", id: "launch" },
        7,
      ),
    );
    const wrapped = compiler.model.compile(
      AutoMovieArchetypePullingBoat.create({ id: "launch" }, 7),
    );
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.model.id, "launch");
    assert.deepEqual(wrapped.value.model.parts, direct.value.model.parts);
    assert.deepEqual(
      wrapped.value.model.dimensions,
      direct.value.model.dimensions,
    );
    assert.deepEqual(inspectArchetypeModel(compiler, wrapped.value), []);
    const faulty = compiler.model.compile(
      AutoMovieArchetypePullingBoat.create({ length: -1 }),
    );
    requireDrawnFaults(faulty);
  });
});

for (const [kind, seed] of [
  ["canoe", 7],
  ["rowboat", 7],
  ["launch", 7],
] as const)
  test(`strakes meet the two ends without moving the seats or oars (${kind})`, () => {
    const params = { kind, ...(kind === "rowboat" ? { measurements: WATERCRAFT_INPUTS.boatMeasurements } : {}) } as const;
    const low = AutoMovieArchetypeBoat.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeBoat.create(params, seed));
    const high = AutoMovieArchetypeBoat.create({ ...params, detail: "high" }, seed);
    for (const detail of [undefined, "low", "high"] as const) {
      const options = detail === undefined ? {} : { detail };
      const wrapped = kind === "canoe"
        ? AutoMovieArchetypeCanoe.create(options, seed)
        : kind === "launch"
          ? AutoMovieArchetypePullingBoat.create(options, seed)
          : AutoMovieArchetypeRowboat.create({ ...options, measurements: WATERCRAFT_INPUTS.boatMeasurements }, seed);
      assert.deepEqual(wrapped, detail === "high" ? high : low);
    }
    assertArchetypeDetail(low, high, kind === "rowboat" ? [{ leftFeather: [45] }, { leftFeather: [90] }] : []);
    const { dimensions, parts } = prepareArchetype(high).model;
    const z: number[] = [];
    for (const { geometry, name } of parts) {
      if (name !== "side-left") continue;
      assert.ok(geometry.type === "mesh");
      for (let i = 2; i < geometry.mesh.positions.length; i += 3) z.push(geometry.mesh.positions[i]!);
    }
    assert.ok(Math.abs(Math.max(...z) - Math.min(...z) - dimensions.length!) <= 1e-12);
  });
