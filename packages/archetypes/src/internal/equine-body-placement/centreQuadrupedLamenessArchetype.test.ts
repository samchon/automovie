import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { centreQuadrupedLamenessArchetype } from "./centreQuadrupedLamenessArchetype";

function part(id: string, transform: IAutoMovieTransform | null): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape: { type: "sphere", radius: 0.1 } },
    material: null,
    attachedBone: null,
    transform,
  };
}

describe("centreQuadrupedLamenessArchetype", (): void => {
  const placed: IAutoMovieTransform = {
    translation: { x: 0.1, y: 1.3, z: -0.5 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };

  test("reads the named part's translation", (): void => {
    assert.deepEqual(centreQuadrupedLamenessArchetype([part("trunk", null), part("hindquarters", placed)], "hindquarters"), placed.translation);
  });

  test("refuses a missing or an unplaced part", (): void => {
    assert.throws(() => centreQuadrupedLamenessArchetype([part("trunk", placed)], "head"), RangeError);
    assert.throws(() => centreQuadrupedLamenessArchetype([part("head", null)], "head"), RangeError);
  });
});
