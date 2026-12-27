import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeMyriapod as Myriapod } from "./AutoMovieArchetypeMyriapod";

for (const seed of [1, 7])
  test(`Myriapod draws flat plates on its segments at seed ${seed} without changing physical parts`, () => {
    const params: Myriapod.IParams = { ...Myriapod.REFERENCE, build: { segments: seed === 1 ? 12 : 8 } };
    const { base, detailed } = assertDetailSelection(
      (options) => Myriapod.create({ ...params, ...options }, seed),
      "body1",
      [{ segment2: [-60] }, { segment3: [60] }],
    );
    let plates = 0;
    for (const [index, { id, name, geometry }] of detailed.entries()) {
      const link = base[index]!.geometry;
      if (!name?.startsWith("body")) {
        assert.deepEqual(geometry, link, id);
        continue;
      }
      ++plates;
      assert.ok(link.type === "primitive" && link.shape.type === "capsule", id);
      assert.ok(geometry.type === "mesh", id);
      const { radius } = link.shape;
      const { positions } = geometry.mesh;
      let [wide, back, belly] = [0, 0, 0];
      for (let i = 0; i < positions.length; i += 3) {
        if (Math.abs(positions[i + 1]!) > 1e-9) continue;
        wide = Math.max(wide, Math.abs(positions[i]!));
        back = Math.max(back, positions[i + 2]!);
        belly = Math.max(belly, -positions[i + 2]!);
      }
      // The legs stay at the link's width. The back is the flatter side.
      assert.ok(Math.abs(wide - radius) < 1e-9, `${id} half width ${wide} vs ${radius}`);
      assert.ok(back > 0 && back < belly && belly < radius, `${id} back ${back}, belly ${belly}`);
    }
    assert.equal(plates, params.build!.segments);
  });
