import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbFrame, IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrameLayers } from "../limb-frame/humanLimbFrameLayers";
import { humanSkeletonChainAxis } from "./humanSkeletonChainAxis";

describe("humanSkeletonChainAxis", () => {
  const chain: IAutoMovieLoftChain = column(5);

  test("reads the axis inside the chain", () => {
    near(humanSkeletonChainAxis(chain, 10), [0, 10, 0]);
    near(humanSkeletonChainAxis(chain, 5), [0, 5, 0]);
  });

  test("clamps a station before or past the chain to its end stations", () => {
    assert.deepEqual(humanSkeletonChainAxis(chain, -7), humanSkeletonChainAxis(chain, 0));
    assert.deepEqual(humanSkeletonChainAxis(chain, 31), humanSkeletonChainAxis(chain, 20));
    near(humanSkeletonChainAxis(chain, 31), [0, 20, 0]);
  });
});

/** A vertical column of round sections of the given radius at stations 0, 10 and 20, its axis on the y axis. */
function column(radius: number): IAutoMovieLoftChain {
  const count: number = 16;
  const samples: IAutoMovieHumanLimbFrame.ISample[] = [0, 10, 20].map(
    (station: number): IAutoMovieHumanLimbFrame.ISample => ({
      station,
      frame: { origin: [0, station, 0], u: [1, 0, 0], v: [0, 0, 1] },
      ring: Array.from({ length: count }, (_: unknown, m: number): AutoMovieVector3Tuple => {
        const phase: number = (2 * Math.PI * m) / count;
        return [radius * Math.cos(phase), station, radius * Math.sin(phase)];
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
