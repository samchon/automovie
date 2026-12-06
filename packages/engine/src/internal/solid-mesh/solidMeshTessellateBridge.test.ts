import type { IAutoMovieSolidMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshCreate } from "./solidMeshCreate";
import { solidMeshTessellateBridge } from "./solidMeshTessellateBridge";

// Ring 0..3: a unit square at z = 0; cycle 4..7: the same square at z = 1.
function tube(): IAutoMovieSolidMesh.IMesh {
  const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
  for (const z of [0, 1]) mesh.positions.push(0, 0, z, 1, 0, z, 1, 1, z, 0, 1, z);
  return mesh;
}

describe("solidMeshTessellateBridge", (): void => {
  test("zips the ring to the cycle with every vertex used", (): void => {
    const band: [number, number, number][] = solidMeshTessellateBridge(tube(), [0, 1, 2, 3], [4, 5, 6, 7], [1, 0, 0]);
    assert.equal(band.length, 8);
    assert.deepEqual([...new Set(band.flat())].sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  });

  test("an opposite outward direction reverses every triangle", (): void => {
    const plus: [number, number, number][] = solidMeshTessellateBridge(tube(), [0, 1, 2, 3], [4, 5, 6, 7], [0, -1, 0]);
    const minus: [number, number, number][] = solidMeshTessellateBridge(tube(), [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 0]);
    assert.deepEqual(minus, plus.map(([a, b, c]: [number, number, number]): [number, number, number] => [a, c, b]));
  });
});
