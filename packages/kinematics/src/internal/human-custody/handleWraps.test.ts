import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { handleWraps } from "./handleWraps";

const handle: Frame = {
  position: { x: 0.12, y: -0.04, z: 0.08 },
  rotation: Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(35),
};

test("handleWraps preserves contact position and strictly opposes the handle normal", () => {
  const normal = Q.rotateVector(handle.rotation, { x: 0, y: 1, z: 0 });
  const elbow = { x: -0.22, y: 1.15, z: 0.05 };
  const world: Frame = {
    position: { x: -0.25, y: 0.9, z: 0.36 },
    rotation: handle.rotation,
  };
  for (const side of ["left", "right"] as const) {
    const wraps = handleWraps(side, handle, { world, elbow });
    assert.equal(wraps.length, 6);
    for (const candidate of wraps) {
      assert.ok(vclose(candidate.position, handle.position, 1e-12));
      const palm = Q.rotateVector(candidate.rotation, { x: 0, y: 1, z: 0 });
      assert.ok(nclose(V.dot(palm, normal), -1, 1e-12), "palm normal must stay strictly opposed to +Y_handle");
    }
    const distalAxis = { x: side === "right" ? 1 : -1, y: 0, z: 0 };
    const alignedDistal = Q.rotateVector(wraps[4]!.rotation, distalAxis);
    const ray = V.subtract(world.position, elbow);
    const projected = V.normalize(V.addScaled(ray, normal, -V.dot(ray, normal)));
    assert.ok(nclose(V.dot(alignedDistal, projected), 1, 1e-12),
      "closed-form forearm wrap aligns distal axis with projected forearm ray");
  }
});

test("handleWraps without elbow returns only the four cardinal palm-inward orientations", () => {
  const withoutRaw = handleWraps("right", handle);
  const withRaw = handleWraps("right", handle, { includeRaw: true });
  assert.equal(withoutRaw.length, 4);
  assert.equal(withRaw.length, 5);
  assert.deepEqual(withRaw[4], handle);
});
