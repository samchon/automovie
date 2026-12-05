import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareHumanRootPhaseClock } from "./prepareHumanRootPhaseClock";
import { prepareHumanRootVectorJet } from "./prepareHumanRootVectorJet";

describe("humanRootClock", () => {
  test("reads the prepared position and both periodic derivatives over the seam", () => {
    const values: AutoMovieVector3Tuple[] = [
      [1, 2, 3],
      [0, 2, 0],
      [-1, 2, -3],
      [0, 2, 0],
    ];
    const read = prepareHumanRootVectorJet(values);
    const jet = read(0);
    // Four equally spaced cardinal values with alternating extrema give
    // C''(0) = -3 / h² for the unit component, where h is π/2 radians.
    near(jet.p, [1, 2, 3]);
    near(jet.first, [0, 0, 0]);
    near(jet.second, [-12 / Math.PI ** 2, 0, -36 / Math.PI ** 2]);
    near(read(Math.PI).p, [-1, 2, -3]);
    const repeated = read(-2 * Math.PI);
    near(repeated.p, [1, 2, 3]);
    near(repeated.second, [-12 / Math.PI ** 2, 0, -36 / Math.PI ** 2]);
  });

  test("inverts a full offset winding in either direction", () => {
    const origin = 0.25;
    for (const direction of [1, -1] as const) {
      const controls: [number, number][] = Array.from({ length: 4 }, (_, i) => [
        7,
        origin + (direction * i * Math.PI) / 2,
      ]);
      const read = prepareHumanRootPhaseClock(controls, direction, "fixture");
      const [ordinate, phase] = read.at(Math.PI / 3);
      assert(Math.abs(ordinate - 7) < 1e-10);
      assert(Math.abs(phase - (origin + direction * Math.PI / 3)) < 1e-10);
      assert(Math.abs(read.clock(phase + 4 * Math.PI) - Math.PI / 3) < 1e-10);
      assert.equal(read.clock(origin), 0);
    }
  });

  test("rejects missing controls and a phase plateau", () => {
    assert.throws(
      () => prepareHumanRootPhaseClock([[1, 0], [1, 1], [1, 2]], 1, "fixture"),
      /needs complete controls/,
    );
    assert.throws(
      () => prepareHumanRootPhaseClock([[1, 0], [1, 1], [1, 1], [1, 3]], 1, "fixture"),
      /not a single monotone graph/,
    );
  });
});

function near(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  for (const index of [0, 1, 2] as const)
    assert(Math.abs(actual[index] - expected[index]) < 1e-10);
}
