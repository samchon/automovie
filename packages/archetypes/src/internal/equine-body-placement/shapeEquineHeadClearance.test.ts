import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shapeEquineHeadClearance } from "./shapeEquineHeadClearance";

function part(shape: IAutoMoviePrimitiveShape): IAutoMovieModelPart {
  return { id: "neck", name: null, geometry: { type: "primitive", shape }, material: null, attachedBone: null, transform: null };
}

describe("shapeEquineHeadClearance", (): void => {
  test("reads a capsule or a cylinder bar", (): void => {
    assert.deepEqual(shapeEquineHeadClearance(part({ type: "capsule", radius: 0.1, height: 0.6 }), "neck"), { type: "capsule", radius: 0.1, height: 0.6 });
    assert.deepEqual(shapeEquineHeadClearance(part({ type: "cylinder", radius: 0.02, height: 0.2 }), "neck"), { type: "cylinder", radius: 0.02, height: 0.2 });
  });

  test("refuses a missing part or one that is no rigid bar", (): void => {
    assert.throws(() => shapeEquineHeadClearance(undefined, "head"), RangeError);
    assert.throws(() => shapeEquineHeadClearance(part({ type: "sphere", radius: 0.1 }), "neck"), RangeError);
    assert.throws(() => shapeEquineHeadClearance(part({ type: "box", width: 1, height: 1, depth: 1 }), "neck"), RangeError);
  });
});
