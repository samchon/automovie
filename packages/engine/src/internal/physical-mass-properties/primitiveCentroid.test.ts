import type { IAutoMoviePrimitiveShape } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { primitiveCentroid } from "./primitiveCentroid";

describe("primitiveCentroid", () => {
  const cases: readonly [IAutoMoviePrimitiveShape, number][] = [
    [{ type: "box", width: 2, height: 3, depth: 4 }, 0],
    [{ type: "sphere", radius: 2 }, 0],
    [{ type: "cylinder", radius: 2, height: 3 }, 0],
    // A solid cone's centroid lies h/4 from its base toward the apex; with the
    // base at y = +h/2 and the apex at -h/2 that is y = h/4 = 1 for h = 4.
    [{ type: "cone", radius: 2, height: 4 }, 1],
    [{ type: "capsule", radius: 2, height: 3 }, 0],
    [{ type: "plane", width: 2, depth: 3 }, 0],
  ];
  for (const [shape, y] of cases)
    it(`places the centroid of a ${shape.type} on its local axis`, () => {
      assert.deepEqual(primitiveCentroid(shape), { x: 0, y, z: 0 });
    });
});
