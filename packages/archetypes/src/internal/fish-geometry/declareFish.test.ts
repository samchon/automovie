import assert from "node:assert/strict";
import { test } from "vitest";

import { CHAIN_INPUTS } from "../../executable/cases/internal/CHAIN_INPUTS";
import { AutoMovieArchetypeFish as Fish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { assertArchetypeDetail } from "../test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";

for (const [peduncle, scale, seed] of [[0.21, 0.8, 3], [0.3, 1.2, 19]] as const)
  test(`the fish profiles meet on each hinge up to the peduncle at ${peduncle} m`, () => {
    const sections = CHAIN_INPUTS.fish.sections.map(({ width, depth }) => ({
      width: width * scale, depth,
    }));
    const params = { ...CHAIN_INPUTS.fish, peduncle, sections };
    const low = Fish.create({ ...params, detail: "low" }, seed);
    const high = Fish.create({ ...params, detail: "high" }, seed);
    assert.deepEqual(low, Fish.create(params, seed));
    const fish = prepareArchetype(high, { tables: [] });
    assertArchetypeDetail(low, high, [-45, 22.5, 45].map((angle) => Object.fromEntries(
      fish.reader.joints.map(({ id }, i) => [id, [i % 2 ? angle : -angle]]),
    )));
    const links = fish.model.parts.filter(({ id }) => id.startsWith("segment-"));
    assert.equal(links.length, sections.length - 1);
    for (const [i, { geometry }] of links.entries()) {
      assert.ok(geometry.type === "mesh");
      const p = geometry.mesh.positions;
      for (const j of [0, 1]) {
        const station: number = j * peduncle / links.length;
        const x: number[] = [];
        const z: number[] = [];
        for (let k: number = 0; k < p.length; k += 3)
          if (Math.abs(p[k + 1]! - station) < 1e-12) {
            x.push(p[k]!);
            z.push(p[k + 2]!);
          }
        for (const halfWidth of [Math.max(...x), -Math.min(...x)])
          assert.ok(Math.abs(2 * halfWidth - sections[i + j]!.width) < 1e-10);
        for (const halfDepth of [Math.max(...z), -Math.min(...z)])
          assert.ok(Math.abs(2 * halfDepth - sections[i + j]!.depth) < 1e-10);
      }
    }
  });
