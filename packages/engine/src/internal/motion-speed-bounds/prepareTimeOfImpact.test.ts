import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTimeOfImpact } from "./prepareTimeOfImpact";

describe("prepareTimeOfImpact", () => {
  const transform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const sphere: IAutoMoviePhysicalShape = { id: "s", kind: "sphere", material: "solid", radius: 0.1, transform };
  const box: IAutoMoviePhysicalShape = {
    id: "b",
    kind: "box",
    material: "solid",
    halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
    transform,
  };

  it("refuses a box on either side and names the side", () => {
    for (const [a, b, axis, value] of [
      [box, sphere, "a.kind", 0],
      [sphere, box, "b.kind", 1],
      [box, box, "a.kind", 0],
    ] as const) {
      const result = prepareTimeOfImpact(a, b);
      assert.equal(result.success, false);
      if (result.success === false) {
        assert.equal(result.type, "pair");
        assert.equal(result.axis, axis);
        assert.equal(result.value, value);
        assert.equal(result.fix, "Supply two sphere or capsule colliders.");
      }
    }
  });

  it("binds two spheres", () => {
    assert.equal(prepareTimeOfImpact(sphere, sphere).success, true);
  });
});
