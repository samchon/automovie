import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieMeshTarget } from "@automovie/interface";
import { pushFlatTriangle } from "./pushFlatTriangle";

const v = (x: number, y: number, z: number) => ({ x, y, z });

describe("pushFlatTriangle", () => {
  test("appends three corners with the face normal and indexes them after the existing vertices", () => {
    const target: IAutoMovieMeshTarget = { positions: [], normals: [], uvs: [], indices: [] };
    pushFlatTriangle(target, [[v(0, 0, 0), 0, 0], [v(2, 0, 0), 1, 0], [v(0, 3, 0), 0, 1]]);
    pushFlatTriangle(target, [[v(0, 0, 1), 0, 0], [v(0, 2, 1), 0, 1], [v(2, 0, 1), 1, 0]]);
    assert.deepEqual(target.positions, [0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0, 1, 0, 2, 1, 2, 0, 1]);
    assert.deepEqual(target.normals.slice(0, 3), [0, 0, 1]);
    assert.deepEqual(target.normals.slice(9, 12), [0, 0, -1]);
    assert.deepEqual(target.uvs, [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0]);
    assert.deepEqual(target.indices, [0, 1, 2, 3, 4, 5]);
  });
});
