import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeHumanArmFamily } from "./placeHumanArmFamily";

function family(key: string, identity?: object): IAutoMovieHumanLimbGoal.IValueFamily {
  return {
    key,
    ...(identity === undefined ? {} : { identity }),
    axes: [],
    choose: (): void => {},
    at: (): IAutoMovieHumanLimbGoal => ({
      point: { x: 0, y: 0, z: 0 },
      bend: { x: 0, y: 0, z: 0 },
    }),
  };
}

describe("placeHumanArmFamily", () => {
  test("finds a keyed family by its key", () => {
    assert.equal(placeHumanArmFamily([family("a"), family("b")], family("b")), 1);
  });

  test("finds a family by its shared identity whatever its key labels it", () => {
    const ball: object = {};
    assert.equal(
      placeHumanArmFamily([family("a"), family("left", ball)], family("right", ball)),
      1,
    );
  });

  test("does not match a key against another family's identity", () => {
    assert.equal(placeHumanArmFamily([family("a", {})], family("a")), -1);
  });
});
