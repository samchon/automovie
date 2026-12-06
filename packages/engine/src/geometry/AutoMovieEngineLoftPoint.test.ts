import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

type Lift = "none" | "both" | "upper";

function column(quintic: boolean, lift: Lift): IAutoMovieLoftChain {
  const zero: number[] = [0, 0, 0, 0];
  return {
    name: "column",
    basis: "spline",
    order: 4,
    rule: "polar",
    samples: 4,
    layers: [0, 2].map((y: number): IAutoMovieLoftChain.ILayer => {
      const frameSlopes: IAutoMovieLoftSectionFrame = {
        origin: [1, 1, 0],
        u: [0, 0, 0],
        v: [0, 0, 0],
      };
      return {
        y,
        coefficients: [3, 0, -3, 0, 0, 3, 0, -3],
        slopes: [...zero, ...zero],
        ...(quintic
          ? {
              curvatures: [...zero, ...zero],
              frame: { origin: [y, y, 0], u: [1, 0, 0], v: [0, 0, 1] },
              frameSlopes,
            }
          : {}),
        ...(lift === "both" || (lift === "upper" && y === 2)
          ? { lift: [2, 2, 2, 2], liftSlopes: zero, liftCurvatures: zero }
          : {}),
      };
    }),
  };
}

describe("AutoMovieEngineLoftPoint", () => {
  test("reads cubic, moving quintic, and lifted points in any sampling order", () => {
    for (const [quintic, lift, x, height] of [
      [false, "none", 0, 1],
      [true, "none", 1, 1],
      [true, "both", 1, 3],
      [false, "upper", 0, 2],
    ] as const) {
      const chain: IAutoMovieLoftChain = column(quintic, lift);
      const readMiddle = AutoMovieEngineLoftPoint.sampler(chain, 1);
      // A radius-3 control contributes 2 at its knot and 11/8 halfway to
      // its neighbour, where the opposite control subtracts 3/48.
      const bottom: number = lift === "both" ? 2 : 0;
      const top: number = lift === "none" ? 2 : 4;
      for (const [station, phase, expected] of [
        [1, -Math.PI / 2, [x, height, -2]],
        [2, 2 * Math.PI, [2 * x + 2, top, 0]],
        [0, Math.PI, [-2, bottom, 0]],
        [1, Math.PI / 4, [x + 11 / 8, height, 11 / 8]],
        [1, -Math.PI / 2, [x, height, -2]],
      ] as const) {
        const point = AutoMovieEngineLoftPoint.point(chain, station, phase);
        if (station === 1) assert.deepEqual(readMiddle(phase), point);
        point.forEach((value: number, index: number): void => {
          assert.ok(
            Math.abs(value - expected[index]!) <= 1e-12,
            `${lift} lift, station ${station}, phase ${phase}, component ${index}: ${value}`,
          );
        });
      }
    }
  });

  test("reads a changed quintic control at the expected station and phase weight", () => {
    const chain: IAutoMovieLoftChain = column(true, "none");
    const moved: IAutoMovieLoftChain = structuredClone(chain);
    moved.layers[1]!.coefficients[0] = 6;
    // The upper control contributes 1/2 at the midpoint and 2/3 at phase zero.
    assert.deepEqual(AutoMovieEngineLoftPoint.point(moved, 1, 0), [4, 1, 0]);
    assert.deepEqual(AutoMovieEngineLoftPoint.sampler(chain, 1)(0), [3, 1, 0]);
  });
});
