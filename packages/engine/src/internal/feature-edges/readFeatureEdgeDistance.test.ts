import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IFeatureEdgeReader } from "./IFeatureEdgeReader";
import { readFeatureEdgeDistance } from "./readFeatureEdgeDistance";

const POINT: IAutoMovieVector3 = { x: 0, y: 0, z: 0 } as IAutoMovieVector3;

function reader(convex: boolean, distance: number): IFeatureEdgeReader {
  return { convex, distance: (): number => distance };
}

describe("readFeatureEdgeDistance", () => {
  test("keeps the nearest listed edge of each sign, capped at the reach", () => {
    const edges: IFeatureEdgeReader[] = [reader(true, 0.3), reader(false, 0.2), reader(true, 0.1), reader(false, 0.9)];
    assert.deepEqual(readFeatureEdgeDistance([0, 1, 2, 3], 0.5, 4, POINT, (i: number) => edges[i]!), { convex: 0.1, concave: 0.2 });
    assert.deepEqual(readFeatureEdgeDistance([3], 0.5, 4, POINT, (i: number) => edges[i]!), { convex: 0.5, concave: 0.5 });
  });

  test("reads only the listed edges and refuses an unmeasured triangle", () => {
    const read: number[] = [];
    readFeatureEdgeDistance([2], 1, 0, POINT, (i: number) => (read.push(i), reader(true, 0)));
    assert.deepEqual(read, [2]);
    assert.throws(() => readFeatureEdgeDistance(undefined, 1, 7, POINT, () => reader(true, 0)), /triangle 7 is not measured/);
  });
});
