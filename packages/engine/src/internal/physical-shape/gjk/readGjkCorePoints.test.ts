import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { readGjkCorePoints } from "./readGjkCorePoints";

const transform = { position: { x: 5, y: 5, z: 5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("readGjkCorePoints", () => {
  it("has no core for a sphere, and a capsule's axis ends along y", () => {
    assert.equal(readGjkCorePoints({ id: "s", material: "m", transform, kind: "sphere", radius: 1 }), undefined);
    assert.deepEqual(readGjkCorePoints({ id: "c", material: "m", transform, kind: "capsule", radius: 0.1, halfLength: 0.4 }), [
      { x: 0, y: -0.4, z: 0 },
      { x: 0, y: 0.4, z: 0 },
    ]);
  });

  it("reads a box's eight corners about its centre, ignoring the transform", () => {
    const corners = readGjkCorePoints({ id: "b", material: "m", transform, kind: "box", halfExtents: { x: 1, y: 2, z: 3 } })!;
    assert.equal(corners.length, 8);
    assert.deepEqual(corners[0], { x: -1, y: -2, z: -3 });
    assert.deepEqual(corners[7], { x: 1, y: 2, z: 3 });
    assert.equal(new Set(corners.map((p) => `${p.x},${p.y},${p.z}`)).size, 8);
  });

  it("borrows a hull's own points", () => {
    const points = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }];
    const hull = { id: "h", material: "m", transform, kind: "hull", points } as IAutoMoviePhysicalShape;
    assert.equal(readGjkCorePoints(hull), points);
  });
});
