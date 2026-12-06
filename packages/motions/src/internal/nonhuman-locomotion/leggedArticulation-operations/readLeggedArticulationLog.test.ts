import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { readLeggedArticulationLog } from "./readLeggedArticulationLog";

const HALF: number = Math.SQRT1_2;

describe("readLeggedArticulationLog", () => {
  test("reads the identity, of either sign, as no turn", () => {
    assert.deepEqual(readLeggedArticulationLog({ x: 0, y: 0, z: 0, w: 1 }), { x: 0, y: 0, z: 0 });
    assert.deepEqual(readLeggedArticulationLog({ x: 0, y: 0, z: 0, w: -1 }), { x: 0, y: 0, z: 0 });
  });

  test("reads a quarter turn about +X as pi/2 along +X", () => {
    const v = readLeggedArticulationLog({ x: HALF, y: 0, z: 0, w: HALF });
    assert.ok(Math.abs(v.x - Math.PI / 2) <= 1e-15);
    assert.equal(v.y, 0);
    assert.equal(v.z, 0);
  });

  test("takes the short way round for the negated quaternion of the same turn", () => {
    // -q is the same quarter turn, so it reads the same vector, not 3pi/2 the other way.
    const v = readLeggedArticulationLog({ x: -HALF, y: 0, z: 0, w: -HALF });
    assert.ok(Math.abs(v.x - Math.PI / 2) <= 1e-15);
  });

  test("keeps every turn within pi", () => {
    // 0.9 of a half turn past pi about +Z: 3pi/2 the long way, pi/2 the short.
    const angle: number = (3 * Math.PI) / 2;
    const v = readLeggedArticulationLog({ x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) });
    assert.ok(Math.abs(v.z + Math.PI / 2) <= 1e-12);
  });
});
