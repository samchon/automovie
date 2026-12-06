import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareKneelFootTurn } from "./prepareKneelFootTurn";

describe("prepareKneelFootTurn", () => {
  const near = (actual: IAutoMovieVector3, expected: IAutoMovieVector3): void =>
    assert.ok(
      Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
      JSON.stringify(actual),
    );
  const pivot: IAutoMovieVector3 = { x: 1, y: 0.1, z: -2 };

  test("turns the root on the circle about the pivot from one end to the other", () => {
    // A quarter turn of radius 0.5 from above the pivot to behind it.
    const turn = prepareKneelFootTurn(
      pivot,
      { x: 1, y: 0.6, z: -2 },
      { x: 1, y: 0.1, z: -2.5 },
    );
    near(turn(0), { x: 1, y: 0.6, z: -2 });
    near(turn(1), { x: 1, y: 0.1, z: -2.5 });
    const half: number = 0.5 * Math.SQRT1_2;
    near(turn(0.5), { x: 1, y: 0.1 + half, z: -2 - half });
    // Every progress keeps the radius; a third of the way is 30 degrees round.
    const third: IAutoMovieVector3 = turn(1 / 3);
    near(third, {
      x: 1,
      y: 0.1 + 0.5 * Math.cos(Math.PI / 6),
      z: -2 - 0.5 * Math.sin(Math.PI / 6),
    });
  });

  test("blends the radius between unequal ends", () => {
    // Radii 0.4 and 0.8 at a right angle: halfway, each end weighs sin 45.
    const turn = prepareKneelFootTurn(
      pivot,
      { x: 1.4, y: 0.1, z: -2 },
      { x: 1, y: 0.9, z: -2 },
    );
    near(turn(0.5), {
      x: 1 + 0.4 * Math.SQRT1_2,
      y: 0.1 + 0.8 * Math.SQRT1_2,
      z: -2,
    });
  });

  test("holds the start for ends at the same bearing", () => {
    const a: IAutoMovieVector3 = { x: 1, y: 0.6, z: -2 };
    const turn = prepareKneelFootTurn(pivot, a, { x: 1, y: 1.1, z: -2 });
    assert.equal(turn(0), a);
    assert.equal(turn(0.5), a);
    assert.equal(turn(1), a);
  });
});
