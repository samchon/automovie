import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape, IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { raiseQuadrupedLamenessArchetype } from "./raiseQuadrupedLamenessArchetype";

function part(id: string, shape: IAutoMoviePrimitiveShape, translation: IAutoMovieVector3): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: { translation, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  };
}

/** An upright 0.6 m neck rooted at (0, 1, 0.7), the head's centre 0.5 m up and 0.4 m forward of the root. */
const PARTS: readonly IAutoMovieModelPart[] = [
  part("neck", { type: "capsule", radius: 0.12, height: 0.6 }, { x: 0, y: 1.3, z: 0.7 }),
  part("head", { type: "capsule", radius: 0.1, height: 0.5 }, { x: 0, y: 1.5, z: 1.1 }),
];

describe("raiseQuadrupedLamenessArchetype", (): void => {
  test("turns the head's centre about the neck's root to the lifted height", (): void => {
    for (const lift of [-0.05, 0.006, 0.024]) {
      const angle: number = raiseQuadrupedLamenessArchetype(PARTS, lift);
      const reach: number = Math.hypot(0.5, 0.4);
      assert.ok(nclose(reach * Math.sin(Math.atan2(0.5, 0.4) + angle), 0.5 + lift, 1e-12), `lift ${lift}`);
    }
  });

  test("needs no turn for no lift", (): void => {
    assert.ok(nclose(raiseQuadrupedLamenessArchetype(PARTS, 0), 0, 1e-15));
  });
});
