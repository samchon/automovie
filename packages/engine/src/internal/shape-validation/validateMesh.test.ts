import type { IAutoMovieMesh, IAutoMovieViolationAppendRangeSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateMesh } from "./validateMesh";

/** A range sink that records each fault as [kind, path, value]. */
function check(over: object): unknown[][] {
  const items: unknown[][] = [];
  const out = {
    push: (kind: unknown, path: unknown, _: unknown, value: unknown): void => void items.push([kind, path, value]),
    range: (path: string, value: number, min: number, max: number): void => {
      if (!(value >= min && value <= max)) items.push(["range", path, value]);
    },
  };
  const mesh = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2], skin: null, ...over };
  validateMesh(mesh as IAutoMovieMesh, "$m", new Set(["hips"]), out as unknown as IAutoMovieViolationAppendRangeSink);
  return items;
}

describe("validateMesh", (): void => {
  test("one indexed triangle with matching attribute buffers is valid", (): void => {
    assert.deepEqual(check({ normals: [0, 0, 1, 0, 0, 1, 0, 0, 1], uvs: [0, 0, 1, 0, 0, 1], colors: [1, 1, 1, 0, 0, 0, 0.5, 0.5, 0.5], reliefWeights: [0, 1, 2] }), []);
  });

  test("a mesh with no vertex is refused", (): void => {
    assert.deepEqual(check({ positions: [], indices: null }), [["type", "$m.positions", 0]]);
  });

  test("attribute buffers must match the vertex count", (): void => {
    const paths = check({ normals: [0, 0, 1], uvs: [0, 0, 1, 0], reliefWeights: [1] }).map((item) => item[1]);
    assert.deepEqual(paths, ["$m.normals", "$m.uvs", "$m.reliefWeights"]);
  });

  test("colour components lie in [0, 1] and relief weights are nonnegative", (): void => {
    assert.deepEqual(check({ colors: [0, 0, 0, 1.5, 0, 0, 0, 0, -0.5], reliefWeights: [0, -1, 0] }), [
      ["range", "$m.colors[3]", 1.5],
      ["range", "$m.colors[8]", -0.5],
      ["range", "$m.reliefWeights[1]", -1],
    ]);
  });

  test("an index must be an integer vertex reference", (): void => {
    const items = check({ indices: [0, 3, 0.5] }).filter((item) => String(item[1]).startsWith("$m.indices["));
    assert.deepEqual(items, [
      ["range", "$m.indices[1]", 3],
      ["range", "$m.indices[2]", 0.5],
    ]);
  });
});
