import type { IAutoMovieSolidMesh, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshTessellateClose } from "./solidMeshTessellateClose";

const surface = (orientation: 1 | -1): IAutoMovieSolidSurface => ({ name: "cap", orientation, jet: (): never => { throw new Error("unused"); } });
const mesh = (): IAutoMovieSolidMesh.IMesh => ({ positions: [], indices: [], coordinates: [], owners: [] });

describe("solidMeshTessellateClose", () => {
  test("winds a closing cap against the surface orientation, flipped again when inverted", () => {
    const triangles: [number, number, number][] = [[0, 1, 2], [2, 3, 0]];
    const outward = mesh();
    solidMeshTessellateClose(outward, triangles, surface(1), false);
    assert.deepEqual(outward.indices, [0, 2, 1, 2, 0, 3]);
    const inward = mesh();
    solidMeshTessellateClose(inward, triangles, surface(-1), false);
    assert.deepEqual(inward.indices, [0, 1, 2, 2, 3, 0]);
    const inverted = mesh();
    solidMeshTessellateClose(inverted, triangles, surface(1), true);
    assert.deepEqual(inverted.indices, [0, 1, 2, 2, 3, 0]);
  });

  test("writes nothing for no triangles", () => {
    const empty = mesh();
    solidMeshTessellateClose(empty, [], surface(1), false);
    assert.deepEqual(empty.indices, []);
  });
});
