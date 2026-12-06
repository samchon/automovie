import type { IAutoMovieLoftChain, IAutoMovieResult } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepare } from "./prepare";

/** Layers whose single coefficient equals c = sqrt(s + 1), closed at s = -1. */
const chain: IAutoMovieLoftChain = {
  name: "column",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: 0, coefficients: [1], slopes: [0] },
    { y: 3, coefficients: [2], slopes: [0] },
  ],
  opposite: { end: "bottom", point: [0, -1, 0] },
};

describe("prepare", () => {
  test("fits the linear coordinate exactly and chains its station jet", () => {
    const result: IAutoMovieResult<IAutoMovieLoftChain> = prepare(chain, { type: "root", pole: -1, end: "bottom" });
    assert.ok(result.success);
    if (!result.success) return;
    const bottom = { station: -1, value: [0], slope: [1], curvature: [0] };
    // c' = 1 / (2 sqrt(s + 1)) and c'' = -1 / (4 (s + 1)^(3/2)) at s = 0 and 3.
    assert.deepEqual(
      result.value.layers.map((layer) => [layer.slopes, layer.curvatures]),
      [
        [[0.5], [-0.25]],
        [[0.25], [-0.03125]],
      ],
    );
    assert.deepEqual(result.value.layers[1]!.coefficientSource, {
      parameter: { type: "root", pole: -1, end: "bottom" },
      slopes: [1],
      curvatures: [0],
      ends: { bottom },
    });
    assert.equal(result.value.pole, undefined);
  });

  test("refuses an inadmissible angle map", () => {
    assert.deepEqual(prepare(chain, { type: "angle", bottom: 3, top: 3 }), {
      success: false,
      reason: "angle parameter needs increasing endpoints and a representable span",
    });
  });

  test("refuses poles that differ from the chain's closed ends", () => {
    assert.deepEqual(prepare(chain, { type: "root", pole: 4, end: "top" }), {
      success: false,
      reason: "coefficient parameter endpoints do not match the chain's actual closing ends",
    });
    assert.deepEqual(prepare({ ...chain, opposite: undefined }, { type: "root", pole: -1, end: "bottom" }), {
      success: false,
      reason: "coefficient parameter endpoints do not match the chain's actual closing ends",
    });
  });

  test("refuses a layer outside the map's domain", () => {
    assert.deepEqual(prepare(chain, { type: "angle", bottom: -1, top: 2 }), {
      success: false,
      reason: "coefficient parameter endpoints do not match the chain's actual closing ends",
    });
    assert.deepEqual(
      prepare(
        { ...chain, pole: { end: "top", point: [0, 2, 0] } },
        { type: "angle", bottom: -1, top: 2 },
      ),
      { success: false, reason: "coefficient source parameters do not increase through intervals" },
    );
  });
});
