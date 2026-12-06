import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { reflectHumanNativeSourceAxis } from "./reflectHumanNativeSourceAxis";

describe("reflectHumanNativeSourceAxis", () => {
  const axis: IAutoMovieViewAxis.IAxis = {
    at: (station) => ({
      origin: [station, 2, 3],
      u: [1 / 3, 2 / 3, 2 / 3],
      v: [2 / 3, 1 / 3, -2 / 3],
    }),
  };

  test("reflects world Z and flips the local v direction of the chart", () => {
    const reflected = reflectHumanNativeSourceAxis(axis);
    assert.deepEqual(reflected.at(7), {
      origin: [7, 2, -3],
      u: [1 / 3, 2 / 3, -2 / 3],
      v: [-2 / 3, -1 / 3, -2 / 3],
    });
    assert.deepEqual(reflectHumanNativeSourceAxis(reflected).at(-2), axis.at(-2));
    assert.equal(reflected.jet?.(7), null);
  });

  test("reflects both derivatives in the requested outline coordinate", () => {
    const coordinate: IAutoMovieConstructionOutlineParameter = {
      type: "angle",
      bottom: 0,
      top: 0.01,
    };
    const reflected = reflectHumanNativeSourceAxis({
      at: axis.at,
      jet(station, parameter) {
        assert.equal(station, 7);
        assert.equal(parameter, coordinate);
        return {
          value: axis.at(station),
          first: {
            origin: [1, 2, 3],
            u: [2 / 3, 1 / 3, -2 / 3],
            v: [-1 / 3, -2 / 3, -2 / 3],
          },
          second: {
            origin: [0, 2, -4],
            u: [-1 / 3, -2 / 3, -2 / 3],
            v: [-2 / 3, -1 / 3, 2 / 3],
          },
        };
      },
    });
    const jet = reflected.jet?.(7, coordinate);
    assert(jet);
    assert.deepEqual(jet.value, reflected.at(7));
    assert.deepEqual(jet.first, {
      origin: [1, 2, -3],
      u: [2 / 3, 1 / 3, 2 / 3],
      v: [1 / 3, 2 / 3, -2 / 3],
    });
    assert.deepEqual(jet.second, {
      origin: [0, 2, 4],
      u: [-1 / 3, -2 / 3, 2 / 3],
      v: [2 / 3, 1 / 3, 2 / 3],
    });
  });
});
