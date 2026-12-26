import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeShrub as Shrub } from "./AutoMovieArchetypeShrub";

for (const [height, width, stems, seed] of [[1.524, 4.572, 3, 2], [6.096, 1.524, 4, 7]] as const)
  test(`tapers ${stems} stems without shortening them or rebinding the crown`, () => {
    const params = { height, width, form: { stems } };
    const low = Shrub.create({ ...params, detail: "low" }, seed);
    const high = Shrub.create({ ...params, detail: "high" }, seed);
    assert.deepEqual(low, Shrub.create(params, seed));
    const base = prepareArchetype(low);
    const detail = prepareArchetype(high);
    assertArchetypeDetail(low, high, [-90, 45, 90].map((angle) => Object.fromEntries(
      base.reader.joints.map(({ id }, i) => [id, [i % 2 ? angle : -angle]]),
    )));
    const crown = base.model.parts.find(({ id }) => id === "crown")!;
    assert.ok(crown.geometry.type === "mesh" && crown.geometry.mesh.skin);
    assert.deepEqual(detail.model.parts.find(({ id }) => id === "crown"), crown);
    for (let i: number = 0; i < stems; ++i) {
      const id: string = `stem-${i}`;
      const before = base.model.parts.find((part) => part.id === id)!.geometry;
      const after = detail.model.parts.find((part) => part.id === id)!.geometry;
      assert.ok(before.type === "primitive" && before.shape.type === "cylinder" && after.type === "mesh");
      const y = after.mesh.positions.filter((_, j) => j % 3 === 1);
      assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - before.shape.height) < 1e-10);
    }
  });
