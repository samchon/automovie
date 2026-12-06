import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBarEquineHeadClearance } from "./prepareBarEquineHeadClearance";

function part(id: string, shape: IAutoMoviePrimitiveShape): IAutoMovieModelPart {
  return { id, name: null, geometry: { type: "primitive", shape }, material: null, attachedBone: null, transform: null };
}

describe("prepareBarEquineHeadClearance", (): void => {
  const parts: readonly IAutoMovieModelPart[] = [
    part("trunk", { type: "capsule", radius: 0.35, height: 1.2 }),
    part("neck", { type: "capsule", radius: 0.12, height: 0.6 }),
  ];

  test("resolves the bar's slot, dimensions and local half axis", (): void => {
    assert.deepEqual(prepareBarEquineHeadClearance(parts, "neck"), {
      id: "neck",
      index: 1,
      height: 0.6,
      half: { x: 0, y: 0.3, z: 0 },
      radius: 0.12,
    });
  });

  test("refuses a part the model lacks", (): void => {
    assert.throws(() => prepareBarEquineHeadClearance(parts, "head"), RangeError);
  });
});
