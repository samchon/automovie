import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape } from "@automovie/interface";

import { radiusEquineBar } from "./radiusEquineBar";

function part(shape: IAutoMoviePrimitiveShape): IAutoMovieModelPart {
  return {
    id: "bar",
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: null,
  };
}

describe("radiusEquineBar", (): void => {
  test("reads a capsule's and a cylinder's radius", (): void => {
    assert.equal(radiusEquineBar(part({ type: "capsule", radius: 0.07, height: 0.4 })), 0.07);
    assert.equal(radiusEquineBar(part({ type: "cylinder", radius: 0.03, height: 0.2 })), 0.03);
  });

  test("gives a sphere or a box no bar radius", (): void => {
    assert.equal(radiusEquineBar(part({ type: "sphere", radius: 0.2 })), 0);
    assert.equal(radiusEquineBar(part({ type: "box", width: 1, height: 1, depth: 1 })), 0);
  });
});
