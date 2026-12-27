import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { WATERCRAFT_INPUTS } from "../../../executable/cases/internal/WATERCRAFT_INPUTS";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe } from "./AutoMovieArchetypeCanoe";

test("a canoe selects its mass from the stated layup", (): void => {
  const [glass, light] = (["fiberglass", "aramidLite"] as const).map((layup) => {
    const result = compiler.model.compile(
      AutoMovieArchetypeCanoe.create({ model: "prospector16", layup }, 7),
    );
    assert.ok(result.success, layup);
    return result.value.model.properties!.mass;
  });
  assert.ok(light! < glass!);
});

for (const kind of ["canoe", "rowboat", "launch"] as const)
  test(`strakes meet the two ends without moving the seats or oars (${kind})`, () => {
    const params = { kind, ...(kind === "rowboat" ? { measurements: WATERCRAFT_INPUTS.boatMeasurements } : {}) } as const;
    const low = AutoMovieArchetypeBoat.create({ ...params, detail: "low" }, 7);
    assert.deepEqual(low, AutoMovieArchetypeBoat.create(params, 7));
    const high = AutoMovieArchetypeBoat.create({ ...params, detail: "high" }, 7);
    const { detailed, dimensions } = assertArchetypeDetail(low, high, kind === "rowboat" ? [{ leftFeather: [45] }, { leftFeather: [90] }] : []);
    const z: number[] = [];
    for (const { geometry, name } of detailed) {
      if (name !== "side-left") continue;
      assert.ok(geometry.type === "mesh");
      for (let i = 2; i < geometry.mesh.positions.length; i += 3) z.push(geometry.mesh.positions[i]!);
    }
    assert.ok(Math.abs(Math.max(...z) - Math.min(...z) - dimensions.length!) <= 1e-12);
  });
