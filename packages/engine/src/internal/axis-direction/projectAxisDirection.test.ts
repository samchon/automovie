import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { projectAxisDirection } from "./projectAxisDirection";

describe("projectAxisDirection", () => {
  const z: AutoMovieVector3Tuple = [0, 0, 1];

  it("removes the tangent component in the ordinary order", () => {
    const projection = projectAxisDirection([3, 4, 7], z, 5);
    assert.deepEqual(projection, { vector: [3, 4, 0], normalNorm: 5, targetNorm: 5 });
  });

  it("scales a subnormal direction by its largest component before projecting", () => {
    const tiny: number = 2 ** -1060;
    const projection = projectAxisDirection([3 * tiny, 4 * tiny, 0], z, 5 * tiny);
    assert.deepEqual(projection.vector, [0.75, 1, 0]);
    assert.equal(projection.normalNorm, 1.25);
    assert.equal(projection.targetNorm, 1.25);
  });

  it("scales a direction whose difference would overflow", () => {
    const huge: number = Number.MAX_VALUE / 2;
    const projection = projectAxisDirection([huge, 0, huge], z, Infinity);
    assert.deepEqual(projection.vector, [1, 0, 0]);
    assert.equal(projection.normalNorm, 1);
    assert.ok(Math.abs(projection.targetNorm - Math.SQRT2) <= 1e-15);
  });

  it("keeps a zero direction and a direction along the tangent unscaled", () => {
    assert.deepEqual(projectAxisDirection([0, 0, 0], z, 0), {
      vector: [0, 0, 0],
      normalNorm: 0,
      targetNorm: 0,
    });
    const along = projectAxisDirection([0, 0, 2], z, 2);
    assert.equal(along.normalNorm, 0);
    // The scaled unit direction then sets the target norm.
    assert.equal(along.targetNorm, 1);
  });
});
