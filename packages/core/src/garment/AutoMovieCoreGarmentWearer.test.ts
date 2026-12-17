import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreGarmentWearer } from "./AutoMovieCoreGarmentWearer";

test("a transverse cut carries ordered physical edges and asymmetric arcs into the wearer's frame", (): void => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0, 2])
    for (const [x, z] of [[-1, -2], [2, -2], [2, 3], [-1, 3]] as const)
      positions.push(x, y, z);
  for (let a = 0; a < 4; ++a) {
    const b: number = (a + 1) % 4;
    indices.push(a, a + 4, b, b, a + 4, b + 4);
  }
  const center = { x: 0, y: 1, z: 0 };
  const wearer = { positions, indices, joints: {} };
  const measured = AutoMovieCoreGarmentWearer.section(wearer, center);
  assert.ok(measured.success);
  const section = measured.value;
  assert.deepEqual([section.frontLeft, section.frontRight, section.backLeft, section.backRight], [5, 4, 4, 3]);
  assert.deepEqual(section.left, { x: 1, y: 0, z: 0 });
  assert.deepEqual(section.front, { x: -0, y: 0, z: 1 });
  assert.deepEqual(section.up, { x: 0, y: 1, z: 0 });
  assert.equal(section.points.length, 8);
  assert.equal(section.edges.length, section.points.length);
  let signed: number = 0;
  for (const [i, p] of section.points.entries()) {
    const [a, b] = section.edges[i]!;
    assert.ok(positions[3 * a + 1]! < center.y && positions[3 * b + 1]! > center.y);
    assert.equal(p.x, (positions[3 * a]! + positions[3 * b]!) / 2);
    assert.equal(p.y, (positions[3 * a + 2]! + positions[3 * b + 2]!) / 2);
    const q = section.points[(i + 1) % section.points.length]!;
    signed += (p.y + q.y) * (p.x - q.x);
  }
  assert.equal(Math.abs(signed), 30);
  assert.equal(section.winding, signed > 0 ? "ccw" : "cw");
  assert.equal(AutoMovieCoreGarmentWearer.section({ ...wearer, indices: indices.slice(3) }, center).success, false);
});
