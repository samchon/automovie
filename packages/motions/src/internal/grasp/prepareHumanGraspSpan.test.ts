import type { IAutoMovieCurlChainUntilContact } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanGraspSpan } from "./prepareHumanGraspSpan";

const identity = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

test("spans the union of the colliders' projections on the axis", () => {
  const colliders: IAutoMovieCurlChainUntilContact.ICollider[] = [
    {
      shape: { kind: "box", id: "b", material: "wood", transform: identity, halfExtents: { x: 0.1, y: 0.2, z: 0.3 } },
      frame: { ...identity, position: { x: 0, y: 1, z: 0 } },
    },
    {
      shape: { kind: "sphere", id: "s", material: "wood", transform: identity, radius: 0.05 },
      frame: { ...identity, position: { x: 0, y: 1.5, z: 0 } },
    },
  ];
  const [low, high] = prepareHumanGraspSpan({ x: 0, y: 1, z: 0 })(colliders);
  // The box covers 0.8..1.2 and the sphere 1.45..1.55 along y.
  assert.ok(Math.abs(low - 0.8) < 1e-12 && Math.abs(high - 1.55) < 1e-12);
  const [l, h] = prepareHumanGraspSpan({ x: 1, y: 0, z: 0 })(colliders);
  assert.ok(Math.abs(l + 0.1) < 1e-12 && Math.abs(h - 0.1) < 1e-12);
  // No collider spans nothing.
  assert.deepEqual(prepareHumanGraspSpan({ x: 0, y: 1, z: 0 })([]), [Infinity, -Infinity]);
});
