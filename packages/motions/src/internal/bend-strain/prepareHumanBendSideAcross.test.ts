import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBendSideAcross } from "./prepareHumanBendSideAcross";

test("drops the offset's component along the unit swivel axis", (): void => {
  const across = prepareHumanBendSideAcross({ x: 1, y: 2, z: 3 }, { x: 0, y: 1, z: 0 });
  assert.deepEqual(across({ x: 4, y: 7, z: 1 }), { x: 3, y: 0, z: -2 });
});

test("returns a vector orthogonal to the axis that restores the offset with its axial part", (): void => {
  const axis = { x: 0.6, y: 0, z: 0.8 };
  const shoulder = { x: -0.2, y: 1.4, z: 0.1 };
  const across = prepareHumanBendSideAcross(shoulder, axis);
  for (const point of [
    { x: 0.3, y: 1.1, z: 0.5 },
    { x: -1, y: 0, z: 2 },
    { x: -0.2, y: 1.4, z: 0.1 },
  ]) {
    const v = { x: point.x - shoulder.x, y: point.y - shoulder.y, z: point.z - shoulder.z };
    const out = across(point);
    const along: number = v.x * axis.x + v.y * axis.y + v.z * axis.z;
    assert.ok(Math.abs(out.x * axis.x + out.y * axis.y + out.z * axis.z) < 1e-12);
    assert.ok(Math.abs(out.x + along * axis.x - v.x) < 1e-12);
    assert.ok(Math.abs(out.y + along * axis.y - v.y) < 1e-12);
    assert.ok(Math.abs(out.z + along * axis.z - v.z) < 1e-12);
  }
});
