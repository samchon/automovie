import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedAttachmentsBarrel } from "./IQuadrupedAttachmentsBarrel";
import { axisPointQuadrupedAttachments } from "./axisPointQuadrupedAttachments";

const AXIS: IQuadrupedAttachmentsBarrel = {
  from: { x: 0, y: 1, z: -0.5 },
  to: { x: 0, y: 1, z: 0.5 },
  section: { halfWidth: 0.3, halfDepth: 0.25 },
};

describe("axisPointQuadrupedAttachments", (): void => {
  test("projects onto the axis inside its span", (): void => {
    // Dyadic stations keep the projection exact.
    assert.deepEqual(axisPointQuadrupedAttachments({ x: 0.2, y: 1.4, z: 0.25 }, AXIS), {
      x: 0,
      y: 1,
      z: 0.25,
    });
  });

  test("clamps beyond either end to that end", (): void => {
    assert.deepEqual(axisPointQuadrupedAttachments({ x: 0, y: 0, z: 3 }, AXIS), AXIS.to);
    assert.deepEqual(axisPointQuadrupedAttachments({ x: 0, y: 0, z: -3 }, AXIS), AXIS.from);
  });

  test("projects onto an oblique axis by the dot product", (): void => {
    // Axis from (0, 0, 0) to (0, 3, 4); the point (0, 5, 0) projects 3 along it.
    const point = axisPointQuadrupedAttachments(
      { x: 0, y: 5, z: 0 },
      { ...AXIS, from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 3, z: 4 } },
    );
    assert.ok(Math.abs(point.y - 1.8) <= 1e-15 && Math.abs(point.z - 2.4) <= 1e-15);
  });

  test("rejects a degenerate axis", (): void => {
    assert.throws(
      () => axisPointQuadrupedAttachments({ x: 0, y: 0, z: 0 }, { ...AXIS, to: AXIS.from }),
      RangeError,
    );
  });
});
