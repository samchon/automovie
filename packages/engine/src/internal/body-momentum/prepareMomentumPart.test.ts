import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMomentumPart } from "./prepareMomentumPart";

const half: number = Math.SQRT1_2;
const segment = {
  bone: "spine" as const,
  mass: 2,
  point: { x: 0.1, y: 0, z: 0 },
  inertia: { x: 0.1, y: 0.2, z: 0.3 },
  axes: { x: 0, y: 0, z: 0, w: 1 },
};

describe("prepareMomentumPart", (): void => {
  test("poses the segment's centre and principal axes on its posed bone", (): void => {
    const bones = [];
    bones[1] = {
      bone: "spine" as const,
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x: 0, y: 1, z: 0 },
      worldRotation: { x: 0, y: half, z: 0, w: half },
    };
    const part = prepareMomentumPart(segment)(bones);
    assert.equal(part.mass, 2);
    assert.equal(part.inertia, segment.inertia);
    // A quarter turn about +y carries +x to -z.
    assert.ok(Math.abs(part.centerOfMass.x) <= 1e-15);
    assert.equal(part.centerOfMass.y, 1);
    assert.ok(Math.abs(part.centerOfMass.z + 0.1) <= 1e-15);
    assert.deepEqual(part.inertiaRotation, { x: 0, y: half, z: 0, w: half });
  });

  test("refuses a pose without the segment's bone", (): void => {
    assert.throws((): unknown => prepareMomentumPart(segment)([]), /needs the posed bone spine/);
  });
});
