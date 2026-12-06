import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanLegVectorRotate } from "./humanLegVectorRotate";

test("turns a vector about a unit axis by the right-hand rule", () => {
  const z: AutoMovieVector3Tuple = [0, 0, 1];
  // A quarter turn about +Z carries +X onto +Y and +Y onto -X.
  near(humanLegVectorRotate([1, 0, 0], z, Math.PI / 2), [0, 1, 0]);
  near(humanLegVectorRotate([0, 1, 0], z, Math.PI / 2), [-1, 0, 0]);

  // The axis component stays, the rest turns in its plane at the same length.
  const axis: AutoMovieVector3Tuple = [0, 0.6, 0.8];
  const v: AutoMovieVector3Tuple = [3, -2, 4];
  for (const angle of [0.3, -1.1, Math.PI]) {
    const out: AutoMovieVector3Tuple = humanLegVectorRotate(v, axis, angle);
    assert(Math.abs(AutoMovieEngineSolidVector.dot(out, axis) - AutoMovieEngineSolidVector.dot(v, axis)) <= 1e-12);
    assert(Math.abs(Math.hypot(...out) - Math.hypot(...v)) <= 1e-12);
  }

  // A full turn and a zero turn both return the vector.
  near(humanLegVectorRotate(v, axis, 2 * Math.PI), v);
  assert.equal(humanLegVectorRotate(v, axis, 0), v);
});

function near(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  for (let k: number = 0; k < 3; ++k)
    assert(
      Math.abs(actual[k]! - expected[k]!) <= 1e-12,
      `${actual} differs from ${expected}`,
    );
}
