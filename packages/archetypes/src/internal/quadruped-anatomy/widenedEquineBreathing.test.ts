import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { widenedEquineBreathing } from "./widenedEquineBreathing";

function part(shape: IAutoMoviePrimitiveShape): IAutoMovieModelPart {
  return {
    id: "leftNostril",
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: null,
  };
}

describe("widenedEquineBreathing", (): void => {
  test("multiplies a round part's radius by 1 + fraction and keeps the rest", (): void => {
    const source = part({ type: "capsule", radius: 0.5, height: 0.05 });
    assert.deepEqual(widenedEquineBreathing(source, 0.5), {
      ...source,
      geometry: {
        type: "primitive",
        shape: { type: "capsule", radius: 0.75, height: 0.05 },
      },
    });
    assert.deepEqual(
      widenedEquineBreathing(part({ type: "sphere", radius: 2 }), 0.25).geometry,
      { type: "primitive", shape: { type: "sphere", radius: 2.5 } },
    );
    assert.deepEqual(
      widenedEquineBreathing(
        part({ type: "cylinder", radius: 4, height: 1 }),
        -0.5,
      ).geometry,
      { type: "primitive", shape: { type: "cylinder", radius: 2, height: 1 } },
    );
  });

  test("returns the same part for no flare or a shape without a radius", (): void => {
    const round = part({ type: "sphere", radius: 1 });
    assert.equal(widenedEquineBreathing(round, 0), round);
    const box = part({ type: "box", width: 1, height: 1, depth: 1 });
    assert.equal(widenedEquineBreathing(box, 0.6), box);
  });
});
