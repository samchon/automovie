import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbFrame, IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrameLayers } from "../limb-frame/humanLimbFrameLayers";
import { humanSkeletonChainEnd } from "./humanSkeletonChainEnd";

describe("humanSkeletonChainEnd", () => {
  test("reads the axis at the last station for the top and the first for the bottom", () => {
    const chain: IAutoMovieLoftChain = column([4, 9, 15]);
    near(humanSkeletonChainEnd(chain, "top"), [0, 15, 0]);
    near(humanSkeletonChainEnd(chain, "bottom"), [0, 4, 0]);
  });
});

/** A vertical column of round sections of radius 5 at the given stations, its axis on the y axis. */
function column(stations: number[]): IAutoMovieLoftChain {
  const count: number = 16;
  const samples: IAutoMovieHumanLimbFrame.ISample[] = stations.map(
    (station: number): IAutoMovieHumanLimbFrame.ISample => ({
      station,
      frame: { origin: [0, station, 0], u: [1, 0, 0], v: [0, 0, 1] },
      ring: Array.from({ length: count }, (_: unknown, m: number): AutoMovieVector3Tuple => {
        const phase: number = (2 * Math.PI * m) / count;
        return [5 * Math.cos(phase), station, 5 * Math.sin(phase)];
      }),
    }),
  );
  return { name: "column", basis: "spline", order: count, samples: count, rule: "arclength", layers: humanLimbFrameLayers(samples, count) };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= 1e-9, `${actual} vs ${expected}`),
  );
}
