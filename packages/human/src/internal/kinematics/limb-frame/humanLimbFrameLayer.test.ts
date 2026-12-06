import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbFrame, IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrameLayer } from "./humanLimbFrameLayer";

const TOLERANCE: number = 1e-12;

describe("humanLimbFrameLayer", () => {
  test("keeps the sample's own controls and takes slopes as central differences of its neighbours", () => {
    // Radius 2 s and origin [0, 3 s, 0]: every control is linear in the station.
    const layer: IAutoMovieLoftChain.ILayer = humanLimbFrameLayer(sample(2), sample(1), sample(4), 8);
    assert.equal(layer.y, 2);
    assert.deepEqual(layer.frame, sample(2).frame);
    assert.deepEqual(layer.frameSlopes, { origin: [0, 3, 0], u: [0, 0, 0], v: [0, 0, 0] });
    // Coefficients are linear in the ring, so their slope is coefficients / station.
    layer.coefficients!.forEach((value: number, k: number): void =>
      assert.ok(Math.abs(layer.slopes![k]! - value / 2) <= TOLERANCE, `slope ${k}`),
    );
    assert.equal(layer.lift!.length, 8);
    for (const value of layer.liftSlopes!) assert.ok(Math.abs(value) <= TOLERANCE);
  });
});

function sample(station: number): IAutoMovieHumanLimbFrame.ISample {
  const origin: AutoMovieVector3Tuple = [0, 3 * station, 0];
  return {
    station,
    frame: { origin, u: [1, 0, 0], v: [0, 0, 1] },
    ring: Array.from({ length: 8 }, (_: unknown, m: number): AutoMovieVector3Tuple => {
      const phase: number = (2 * Math.PI * m) / 8;
      return [2 * station * Math.cos(phase), origin[1], 2 * station * Math.sin(phase)];
    }),
  };
}
