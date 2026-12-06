import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareReadGroundSample } from "./prepareReadGroundSample";

/** A two-by-two metre field whose corners rise by two metres per metre of X and one of Z. */
const field: IAutoMovieWorldSurface = {
  id: "terrace", walkable: true,
  polygon: [{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 2 }, { x: 0, z: 2 }],
  height: { kind: "heightfield", originX: 0, originZ: 0, spacingX: 2, spacingZ: 2, columns: 2, rows: 2, samples: [3, 7, 5, 9] },
};

describe("prepareReadGroundSample", () => {
  test("returns the first containing surface with its own normal and refuses missing support", () => {
    const flat: IAutoMovieWorldSurface = { ...field, id: "higher", height: { kind: "constant", value: 20 } };
    const at = prepareReadGroundSample([field, flat]);
    // Bilinear at the centre: (3 + 7 + 5 + 9) / 4.
    assert.equal(at({ x: 1, z: 1 })?.height, 6);
    // The far corner lies on the footprint's edge.
    assert.equal(at({ x: 2, z: 2 })?.height, 9);
    assert.deepEqual(prepareReadGroundSample([flat, field])({ x: 1, z: 1 }), { height: 20, normal: { x: 0, y: 1, z: 0 } });
    assert.equal(at({ x: 3, z: 3 }), null);
    assert.equal(prepareReadGroundSample([])({ x: 0, z: 0 }), null);
  });
});
