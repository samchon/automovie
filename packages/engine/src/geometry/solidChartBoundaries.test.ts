import {
  AutoMovieEngineSolidBody as Body,
  AutoMovieEngineSolidMeshConstraints as Constraints,
} from "@automovie/engine";
import type { IAutoMovieSolidBody } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";

describe("solid chart boundaries", () => {
  test("preserves the cover turn when reversing an edge or choosing its periodic image", () => {
    assert.equal(Constraints.key({ a: 4, b: 9, turn: 1 }), "4/9/1");
    assert.equal(Constraints.key({ a: 9, b: 4, turn: -1 }), "4/9/1");
    assert.equal(Constraints.turnKey(5, 5, -2), "5/5/2");
    assert.equal(Constraints.turnKey(5, 5, 2), "5/5/2");
    assert.equal(Constraints.pairKey(9, 4), "4/9");
    assert.deepEqual(Constraints.midpoint([1.7e308, 0], [1.7e308, 4]), [1.7e308, 2]);
    assert.deepEqual(Constraints.images(9, 0, 2, undefined), [0]);
    assert.deepEqual(Constraints.images(9, 0, 2, 10), [-2, -1, 0]);
  });

  test("marks only the end bounded by an existing trim cycle", () => {
    const body: IAutoMovieSolidBody.IBody = {
      name: "one prepared face",
      faces: [{
        surface: {
          name: "unread surface",
          orientation: 1,
          jet: () => assert.fail("cycle ownership should not evaluate surface geometry"),
        },
        stations: [0, 1],
        phases: [0, 1],
        cycles: [{ kind: "start", vertices: [], chart: [], neighbours: [] }],
      }],
      mesh: { positions: [], indices: [], coordinates: [], owners: [] },
      blends: [],
    };
    assert.equal(Body.ended(body, 0, "start"), true);
    assert.equal(Body.ended(body, 0, "end"), false);
  });
});
