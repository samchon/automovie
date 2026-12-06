import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { halfPlanes } from "./halfPlanes";

describe("halfPlanes", () => {
  test("bears nothing on an empty hull", () => {
    assert.deepEqual(halfPlanes([]), { anchors: [], normals: [], through: [] });
  });

  test("bounds a point by four axis half-planes that meet only at it", () => {
    const p = { x: 0.3, z: -0.2 };
    const planes = halfPlanes([p]);
    assert.deepEqual(planes.anchors, [p, p, p, p]);
    assert.deepEqual(planes.normals, [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -1 }]);
    assert.ok(planes.through.every((t) => t.kind === "point"));
    // Two coincident corners are the same point.
    assert.deepEqual(halfPlanes([p, { ...p }]).normals, planes.normals);
  });

  test("bounds a segment by its two sides and an inward cap at each end", () => {
    const a = { x: 0, z: 0 };
    const b = { x: 3, z: 4 };
    const planes = halfPlanes([a, b]);
    assert.deepEqual(planes.anchors, [a, a, a, b]);
    assert.deepEqual(planes.normals, [
      { x: -0.8, z: 0.6 },
      { x: 0.8, z: -0.6 },
      { x: 0.6, z: 0.8 },
      { x: -0.6, z: -0.8 },
    ]);
    assert.deepEqual(planes.through.map((t) => t.kind), ["side", "side", "cap", "cap"]);
    // The segment's middle is on both side lines and inside both caps.
    const m = { x: 1.5, z: 2 };
    const distances = planes.normals.map((n, k) => n.x * (m.x - planes.anchors[k]!.x) + n.z * (m.z - planes.anchors[k]!.z));
    assert.ok(Math.abs(distances[0]!) < 1e-12 && Math.abs(distances[1]!) < 1e-12);
    assert.ok(distances[2]! > 0 && distances[3]! > 0);
  });

  test("bounds a polygon by its edges, each normal inward, each edge through consecutive corners", () => {
    const triangle = [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 0, z: 3 }];
    const planes = halfPlanes(triangle);
    assert.deepEqual(planes.through, [
      { kind: "side", p: 0, q: 1 },
      { kind: "side", p: 1, q: 2 },
      { kind: "side", p: 2, q: 0 },
    ]);
    const centroid = { x: 4 / 3, z: 1 };
    planes.normals.forEach((n, k) => {
      const a = planes.anchors[k]!;
      assert.ok(n.x * (centroid.x - a.x) + n.z * (centroid.z - a.z) > 0);
    });
    // The hypotenuse 3x + 4z = 12 has inward normal (-0.6, -0.8).
    assert.ok(Math.abs(planes.normals[1]!.x + 0.6) < 1e-15 && Math.abs(planes.normals[1]!.z + 0.8) < 1e-15);
  });
});
