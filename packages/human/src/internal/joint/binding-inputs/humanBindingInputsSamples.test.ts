import type { IAutoMovieHumanBindingInputs, IAutoMovieHumanChainRings } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanBindingInputsSamples } from "./humanBindingInputsSamples";

describe("humanBindingInputsSamples", () => {
  test("keeps every fourth of the 48 ring phases, every chain in order, scaled to metres", () => {
    const samples: Float64Array = humanBindingInputsSamples(inputs([ring("trunk", 2), ring("leg.left", 1)], 0.001));
    // Two rings of the trunk then one of the leg give 12 samples per ring.
    assert.equal(samples.length, 3 * 12 * 3);
    for (let n: number = 0; n < 24; ++n) {
      const k: number = 4 * n;
      assert.deepEqual([samples[3 * n], samples[3 * n + 1], samples[3 * n + 2]], [k * 0.001, 2 * k * 0.001, -k * 0.001]);
    }
    assert.equal(samples[3 * 24], 0);
  });

  test("gives nothing for no rings", () => {
    assert.equal(humanBindingInputsSamples(inputs([], 1)).length, 0);
  });
});

/** A chain's rings whose point k is (k, 2k, -k). */
function ring(chain: string, stations: number): IAutoMovieHumanChainRings {
  const points: number[] = [];
  for (let k: number = 0; k < 48 * stations; ++k) points.push(k, 2 * k, -k);
  return { chain, phases: 48, stations: Array.from({ length: stations }, (_: unknown, i: number): number => 10 * i), points };
}

function inputs(rings: IAutoMovieHumanChainRings[], scale: number): IAutoMovieHumanBindingInputs.IInputs {
  return {
    scale,
    stature: 1750,
    joints: [],
    rings,
    neutral: { joints: [], turns: new Map(), resting: new Map(), forearms: new Map() },
    turns: new Map(),
    crotch: 0.8,
    lips: null,
  };
}
