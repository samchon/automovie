import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBird as Bird } from "./AutoMovieArchetypeBird";

for (const [length, span, seed] of [[0.3, 0.67, 13], [0.36, 0.5, 29]] as const)
  test(`profiled wings retain a ${span} m span and touch at the wrist`, () => {
    const params = { length, span };
    const low = Bird.create({ ...params, detail: "low" }, seed);
    const high = Bird.create({ ...params, detail: "high" }, seed);
    assert.deepEqual(low, Bird.create(params, seed));
    const { reader } = prepareArchetype(high, { tables: ["mesh"] });
    assertArchetypeDetail(low, high, [-90, 0, 90].map((angle) => ({
      leftShoulder: [angle], rightShoulder: [-angle],
      leftWrist: [45 + angle / 2], rightWrist: [45 - angle / 2],
    })));
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const { mesh } = requireArchetypeFixture(reader.read({
        type: "mesh", part: `${side}-hand-wing`, state: {},
      }));
      const tips = mesh.positions.filter((_, i) => i % 3 === 0).map((x) => x * sign);
      assert.ok(Math.abs(Math.max(...tips) - span / 2) < 1e-10);
      const arm = requireArchetypeFixture(reader.read({
        type: "mesh", part: `${side}-arm-wing`, state: {},
      })).mesh;
      const under = arm.positions.filter((_, i) => i % 3 === 1);
      const over = mesh.positions.filter((_, i) => i % 3 === 1);
      assert.ok(Math.abs(Math.min(...under) - Math.max(...over)) < 1e-10);
    }
  });
