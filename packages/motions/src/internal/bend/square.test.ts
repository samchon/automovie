import { AutoMovieEngineVector3 } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { square } from "./square";

describe("square", () => {
  test("removes the component along the axis and normalizes", () => {
    assert.ok(vclose(square({ x: 3, y: 5, z: 0 }, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 }, 1e-15));
  });

  test("returns a unit direction square to any unit axis", () => {
    const axis = AutoMovieEngineVector3.normalize({ x: 1, y: -2, z: 0.5 });
    const squared = square({ x: 0.3, y: 0.7, z: -0.2 }, axis);
    assert.ok(Math.abs(AutoMovieEngineVector3.length(squared) - 1) < 1e-12);
    assert.ok(Math.abs(AutoMovieEngineVector3.dot(squared, axis)) < 1e-12);
  });
});
