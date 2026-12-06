import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crossings } from "./crossings";
import type { IArc } from "./IArc";

const arc: IArc = { fixed: { x: 0, y: 1, z: 0 }, radial: { x: 0.2, y: 0, z: 0 }, tangent: { x: 0, y: 0, z: 0.2 } };
const at = (angle: number) => ({
  x: arc.fixed.x + arc.radial.x * Math.cos(angle) + arc.tangent.x * Math.sin(angle),
  z: arc.fixed.z + arc.radial.z * Math.cos(angle) + arc.tangent.z * Math.sin(angle),
});

test("yields the two angles at which the centre's arc meets each edge line it reaches", () => {
  // A square of half-width 0.1 about the arc's centre: the circle of radius 0.2 meets every edge line twice.
  const hull = [{ x: -0.1, y: 0, z: -0.1 }, { x: 0.1, y: 0, z: -0.1 }, { x: 0.1, y: 0, z: 0.1 }, { x: -0.1, y: 0, z: 0.1 }];
  const angles = [...crossings(arc, hull)];
  assert.equal(angles.length, 8);
  for (const [k, angle] of angles.entries()) {
    assert.ok(angle >= -Math.PI && angle <= Math.PI);
    const edge = Math.floor(k / 2);
    const a = hull[edge]!;
    const b = hull[(edge + 1) % hull.length]!;
    const p = at(angle);
    // On the edge's line: the cross product of the edge with the point's offset vanishes.
    const cross = (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
    assert.ok(Math.abs(cross) < 1e-12, `edge ${edge}`);
  }
});

test("skips an edge line the arc cannot reach and an arc of no radius", () => {
  const far = [{ x: 1, y: 0, z: -1 }, { x: 1, y: 0, z: 1 }, { x: 2, y: 0, z: 0 }];
  assert.deepEqual([...crossings(arc, far)].length, 0);
  assert.deepEqual([...crossings({ ...arc, radial: { x: 0, y: 0, z: 0 }, tangent: { x: 0, y: 0, z: 0 } }, far)], []);
});
