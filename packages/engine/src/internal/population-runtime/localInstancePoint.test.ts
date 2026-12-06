import type { IAutoMovieInstanceSetPlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { localInstancePoint } from "./localInstancePoint";

const SET = { id: "trees", seed: 9 } as IAutoMovieInstanceSetPlacement;

describe("localInstancePoint", () => {
  test("fills a grid row by row, centred on its columns", () => {
    const layout = { kind: "grid", rows: 2, columns: 3, spacing: { x: 2, z: 5 } } as const;
    assert.deepEqual(localInstancePoint(SET, layout, 0), { x: -2, y: 0, z: 0 });
    assert.deepEqual(localInstancePoint(SET, layout, 4), { x: 0, y: 0, z: 5 });
  });

  test("stacks a lattice layer by layer", () => {
    const layout = {
      kind: "lattice",
      rows: 2,
      columns: 2,
      layers: 2,
      spacing: { x: 1, y: 3, z: 2 },
    } as const;
    // Slot 7: layer 1, row 1, column 1.
    assert.deepEqual(localInstancePoint(SET, layout, 7), { x: 0.5, y: 3, z: 2 });
    assert.deepEqual(localInstancePoint(SET, layout, 0), { x: -0.5, y: 0, z: 0 });
  });

  test("keeps a scatter point on the ground inside its radius", () => {
    const layout = { kind: "scatter", radius: 3 } as const;
    for (let slot: number = 0; slot < 40; ++slot) {
      const point = localInstancePoint(SET, layout, slot);
      assert.equal(point.y, 0);
      assert.ok(Math.hypot(point.x, point.z) <= 3);
    }
  });

  test("reads an explicit translation and refuses a slot without one", () => {
    const translation = { x: 1, y: 2, z: 3 };
    const layout = {
      kind: "explicit" as const,
      transforms: [
        {
          id: "a",
          translation,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      ],
    };
    assert.equal(localInstancePoint(SET, layout, 0), translation);
    assert.throws(
      () => localInstancePoint(SET, layout, 1),
      new Error('Instance set "trees" slot 1 has no explicit transform.'),
    );
  });
});
