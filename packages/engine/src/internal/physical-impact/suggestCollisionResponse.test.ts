import type { IAutoMovieImpactBodyState } from "@automovie/interface";

import { createSkeleton } from "../../../../../tooling/test-runner/src/support/archetypes/createSkeleton";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { suggestCollisionResponse } from "./suggestCollisionResponse";

describe("suggestCollisionResponse", () => {
  it("composes the impulse, the push and the bounded head flinch", () => {
    // Closing speed 1 over the combined inverse mass 1/2 + 1/2 gives impulse
    // (1, 0, 0); gain 10 degrees per impulse gives a 10-degree push and flinch.
    const response = suggestCollisionResponse({
      a: body(2, 0),
      b: body(2, -1),
      normal: { x: 1, y: 0, z: 0 },
      gainDegPerImpulse: 10,
      chain: ["head"],
      skeleton: createSkeleton(),
    });
    assert.deepEqual(response.impact.impulse, { x: 1, y: 0, z: 0 });
    assert.equal(response.impact.speed, 1);
    assert.equal(response.push.flexion, 10);
    assert.equal(response.recoil?.joints[0]?.bone, "head");
    assert.equal(response.recoil?.joints[0]?.flexion, 10);
  });

  it("returns no recoil without a struck chain", () => {
    const response = suggestCollisionResponse({
      a: body(2, 0),
      b: body(2, -1),
      normal: { x: 1, y: 0, z: 0 },
      gainDegPerImpulse: 10,
    });
    assert.equal(response.recoil, null);
  });
});

function body(mass: number, vx: number): IAutoMovieImpactBodyState {
  return {
    mass,
    velocity: { x: vx, y: 0, z: 0 },
    restitution: 0,
    hardness: 0.5,
    penetrability: 0,
  };
}
