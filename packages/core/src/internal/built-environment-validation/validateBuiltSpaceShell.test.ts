import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IAutoMovieSpaceShell } from "@automovie/interface";

import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import { validateBuiltSpaceShell } from "./validateBuiltSpaceShell";

describe("validateBuiltSpaceShell", (): void => {
  it("admits a closed shell at any scale, as the facet bound is relative to its sides", (): void => {
    for (const side of [1e-7, 1, 1e4]) {
      const collector = new AutoMovieCoreViolationCollector();
      validateBuiltSpaceShell(tetrahedron(side, side), "shell", collector);
      assert.deepEqual(collector.items, [], `a side of ${side} m`);
    }
  });

  it("refuses a facet whose corners lie on one line", (): void => {
    const collector = new AutoMovieCoreViolationCollector();
    validateBuiltSpaceShell(tetrahedron(1, 0), "shell", collector);
    assert.equal(collector.items.length, 1);
    assert.equal(collector.items[0]!.path, "shell.triangles[3]");
  });
});

/**
 * A tetrahedron on the origin and the three axes, wound outward; `lift` is the
 * height of its corner on Z, so at zero its two facets on Z lie flat.
 */
function tetrahedron(side: number, lift: number): IAutoMovieSpaceShell {
  return {
    vertices: [
      { x: 0, y: 0, z: 0 },
      { x: side, y: 0, z: 0 },
      { x: 0, y: side, z: 0 },
      { x: 0, y: 0, z: lift },
    ],
    triangles: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3],
  };
}
