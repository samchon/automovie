import { describe, expect, it } from "vitest";

import { AutoMovieGeometryQuaternion } from "./AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRigidTransform } from "./AutoMovieGeometryRigidTransform";

describe("AutoMovieGeometryRigidTransform.composeRootPivot", () => {
  it("matches exact rigid composition about a nonzero bind pivot under 180-degree turns", () => {
    const Q = AutoMovieGeometryQuaternion;
    const bindPivot = { x: 0.12, y: 0.94, z: -0.07 };
    const root = {
      position: { x: 0.3, y: -0.05, z: 0.4 },
      rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(37),
    };
    const external = {
      position: { x: -1.5, y: 0.25, z: 2.2 },
      rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
    };

    const composed = AutoMovieGeometryRigidTransform.composeRootPivot(
      root,
      external,
      bindPivot,
    );

    // For any mesh point p, applying root around bindPivot then external:
    //   p_root = R_0 * (p - j_0) + j_0 + t_0
    //   p_world = R_ext * p_root + t_ext
    // must match applying composed around bindPivot:
    //   p_comp = R_0' * (p - j_0) + j_0 + t_0'
    const p = { x: 0.41, y: 1.53, z: 0.22 };
    const rel = {
      x: p.x - bindPivot.x,
      y: p.y - bindPivot.y,
      z: p.z - bindPivot.z,
    };
    const r0Rel = Q.rotateVector(root.rotation, rel);
    const pRoot = {
      x: r0Rel.x + bindPivot.x + root.position.x,
      y: r0Rel.y + bindPivot.y + root.position.y,
      z: r0Rel.z + bindPivot.z + root.position.z,
    };
    const extPRoot = Q.rotateVector(external.rotation, pRoot);
    const pWorld = {
      x: extPRoot.x + external.position.x,
      y: extPRoot.y + external.position.y,
      z: extPRoot.z + external.position.z,
    };

    const compRel = Q.rotateVector(composed.rotation, rel);
    const pComp = {
      x: compRel.x + bindPivot.x + composed.position.x,
      y: compRel.y + bindPivot.y + composed.position.y,
      z: compRel.z + bindPivot.z + composed.position.z,
    };

    expect(Math.hypot(pComp.x - pWorld.x, pComp.y - pWorld.y, pComp.z - pWorld.z)).toBeLessThan(1e-14);
  });
});
