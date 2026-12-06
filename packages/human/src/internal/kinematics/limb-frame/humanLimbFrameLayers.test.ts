import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbFrame, IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrameLayers } from "./humanLimbFrameLayers";

const TOLERANCE: number = 1e-12;
const STATIONS: number[] = [0, 1, 3];

describe("humanLimbFrameLayers", () => {
  test("differentiates a quadratic exactly inside and by one-sided differences at the ends", () => {
    // Origin height s^2: interior slope 2 s exact on uneven spacing, end slopes the chords' slopes.
    const layers: IAutoMovieLoftChain.ILayer[] = humanLimbFrameLayers(STATIONS.map(sample), 4);
    assert.deepEqual(
      layers.map((layer: IAutoMovieLoftChain.ILayer): number => layer.y),
      STATIONS,
    );
    near(layers.map((layer: IAutoMovieLoftChain.ILayer): number => layer.frameSlopes!.origin[1]), [1, 2, 4]);
    for (const layer of layers) {
      near([...layer.frameSlopes!.u, ...layer.frameSlopes!.v], [0, 0, 0, 0, 0, 0]);
      near(layer.frameSlopes!.origin, [0, layer.frameSlopes!.origin[1], 0]);
    }
  });

  test("gives an unchanging ring zero coefficient and lift slopes at every station", () => {
    const layers: IAutoMovieLoftChain.ILayer[] = humanLimbFrameLayers(STATIONS.map(sample), 4);
    for (const layer of layers) {
      assert.equal(layer.coefficients!.length, 8);
      assert.equal(layer.lift!.length, 4);
      near([...layer.slopes!, ...layer.lift!, ...layer.liftSlopes!], new Array<number>(16).fill(0));
    }
  });
});

function sample(station: number): IAutoMovieHumanLimbFrame.ISample {
  const origin: AutoMovieVector3Tuple = [0, station * station, 0];
  return {
    station,
    frame: { origin, u: [1, 0, 0], v: [0, 0, 1] },
    ring: Array.from({ length: 4 }, (_: unknown, m: number): AutoMovieVector3Tuple => {
      const phase: number = (Math.PI * m) / 2;
      return [5 * Math.cos(phase), origin[1], 5 * Math.sin(phase)];
    }),
  };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
