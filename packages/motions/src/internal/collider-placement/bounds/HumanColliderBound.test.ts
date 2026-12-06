import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanColliderBoundResult } from "./IHumanColliderBoundResult";
import { HumanColliderBound } from "./HumanColliderBound";

describe("HumanColliderBound", () => {
  const base = {
    id: "shape",
    material: "skin",
    transform: {
      position: { x: 5, y: 5, z: 5 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  // Every primitive is bounded about its own origin, not its placed position.
  function about(bound: IHumanColliderBoundResult, radius: number): void {
    assert.deepEqual(bound.centre, { x: 0, y: 0, z: 0 });
    assert.ok(Math.abs(bound.radius - radius) < 1e-12, `${bound.radius}`);
  }

  test("bounds a sphere by its radius", () => {
    about(HumanColliderBound({ ...base, kind: "sphere", radius: 0.1 }), 0.1);
  });

  test("bounds a capsule by its half length and radius", () => {
    about(
      HumanColliderBound({ ...base, kind: "capsule", radius: 0.05, halfLength: 0.2 }),
      0.25,
    );
  });

  test("bounds a box by its half diagonal", () => {
    about(
      HumanColliderBound({
        ...base,
        kind: "box",
        halfExtents: { x: 0.3, y: 0.4, z: 1.2 },
      }),
      1.3,
    );
  });
});
