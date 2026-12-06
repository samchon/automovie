import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { productionSoftBodyUsesMovingBoundary } from "./productionSoftBodyUsesMovingBoundary";

const still = {
  anchors: [{ id: "pin", particle: 0, position: null }],
  colliders: [
    {
      kind: "sphere" as const,
      id: "ball",
      center: { x: 0, y: 0, z: 0 },
      radius: 1,
    },
  ],
  skin: null,
};

test("finds no moving boundary in static anchors and colliders", () => {
  assert.equal(productionSoftBodyUsesMovingBoundary(still), false);
  assert.equal(
    productionSoftBodyUsesMovingBoundary({ ...still, skin: undefined }),
    false,
  );
});

test("finds a bound anchor, a body capsule or a skin", () => {
  assert.equal(
    productionSoftBodyUsesMovingBoundary({
      ...still,
      anchors: [
        {
          id: "hand",
          particle: 1,
          position: null,
          binding: { kind: "node", node: "door", offset: { x: 0, y: 0, z: 0 } },
        },
      ],
    }),
    true,
  );
  assert.equal(
    productionSoftBodyUsesMovingBoundary({
      ...still,
      colliders: [
        {
          kind: "body-capsule",
          id: "arm",
          actor: "hero",
          capsule: { from: "leftUpperArm", to: "leftLowerArm", radius: 0.1 },
        },
      ],
    }),
    true,
  );
  assert.equal(
    productionSoftBodyUsesMovingBoundary({
      ...still,
      skin: { actor: "hero", particles: [] },
    }),
    true,
  );
});
