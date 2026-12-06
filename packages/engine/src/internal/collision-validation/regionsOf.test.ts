import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { IPreparedPart } from "./IPreparedPart";
import { regionsOf } from "./regionsOf";

const part = (id: string, region: string | undefined, x: number): IPreparedPart => {
  const source: IAutoMovieSceneCollision.IPart = { id, region, geometry: null };
  return { source, bounds: { min: { x, y: 0, z: 0 }, max: { x: x + 1, y: 1, z: 1 } }, shape: null, margin: 0 };
};

describe("regionsOf", (): void => {
  test("folds parts into named regions in code-unit order with united bounds", (): void => {
    const a = part("a", "torso", 4);
    const b = part("b", undefined, 0);
    const c = part("c", "torso", 1);
    const regions = regionsOf([a, b, c]);
    assert.deepEqual(regions.map(({ id }) => id), ["", "torso"]);
    assert.deepEqual(regions[1]!.parts, [a, c]);
    assert.deepEqual(regions[1]!.bounds, { min: { x: 1, y: 0, z: 0 }, max: { x: 5, y: 1, z: 1 } });
  });
});
