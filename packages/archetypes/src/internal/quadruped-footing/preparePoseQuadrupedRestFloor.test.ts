import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePoseQuadrupedRestFloor } from "./preparePoseQuadrupedRestFloor";

function sphere(id: string, radius: number): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape: { type: "sphere", radius } },
    material: null,
    attachedBone: null,
    transform: null,
  };
}

const AT: IAutoMovieTransform = {
  translation: { x: 0, y: 1, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

const SOURCE = {
  parts: [sphere("ball", 0.25), sphere("strap", 0.125)],
  convexCells: new Map(),
  spans: [{ id: "strap" }],
};

describe("preparePoseQuadrupedRestFloor", (): void => {
  test("reads a rigid part by its prepared geometry and a span by its current one", (): void => {
    const [ball, strap] = preparePoseQuadrupedRestFloor(SOURCE);
    assert.ok(ball !== undefined && strap !== undefined, "both parts are prepared");
    // The rigid ball ignores a posed part's geometry.
    assert.equal(ball(sphere("ball", 0.5), AT), 0.75);
    // The span is laid again between its ends, so it reads what it is given.
    assert.equal(strap(sphere("strap", 0.5), AT), 0.5);
    assert.equal(strap(sphere("strap", 0.125), AT), 0.875);
  });

  test("prepares the given parts in their order", (): void => {
    const floors = preparePoseQuadrupedRestFloor(SOURCE, [sphere("ball", 0.5)]);
    const [floor] = floors;
    assert.equal(floors.length, 1);
    assert.ok(floor !== undefined, "the given part is prepared");
    assert.equal(floor(sphere("ball", 0.25), AT), 0.5);
  });
});
