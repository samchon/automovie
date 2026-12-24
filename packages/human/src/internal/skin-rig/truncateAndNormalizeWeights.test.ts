import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieSkinJoint } from "@automovie/interface";

import { truncateAndNormalizeWeights } from "./truncateAndNormalizeWeights";

describe("truncateAndNormalizeWeights", (): void => {
  const tied: [AutoMovieSkinJoint, number][] = [
    ["tongueTip", 0.4],
    ["tongueBlade", 0.3],
    ["tongueBladeDorsum", 0.2],
    ["leftTongueBladeMargin", 0.05],
    ["rightTongueBladeMargin", 0.05],
  ];

  test("keeps the four heaviest and normalizes them", (): void => {
    const binding = truncateAndNormalizeWeights(
      [...tied.slice(0, 4), ["rightTongueBladeMargin", 0.04]],
      "jaw",
    );
    assert.deepEqual(binding.joints, [
      "tongueTip",
      "tongueBlade",
      "tongueBladeDorsum",
      "leftTongueBladeMargin",
    ]);
    assert.ok(Math.abs(binding.weights.reduce((a, b) => a + b) - 1) < 1e-15);
  });

  test("drops joints that tie across the cut together", (): void => {
    const binding = truncateAndNormalizeWeights(tied, "jaw");
    assert.deepEqual(binding.joints, [
      "tongueTip",
      "tongueBlade",
      "tongueBladeDorsum",
      "tongueTip",
    ]);
    [0.4, 0.3, 0.2, 0].forEach((w: number, k: number): void =>
      assert.ok(Math.abs(binding.weights[k]! - w / 0.9) < 1e-15),
    );
    assert.ok(Math.abs(binding.discardedMass - 0.1) < 1e-12);
  });

  test("keeps a tie inside the cut, a lone joint and a row of equal joints", (): void => {
    const inside = truncateAndNormalizeWeights(
      [
        ["tongueTip", 0.5],
        ["leftTongueBladeMargin", 0.2],
        ["rightTongueBladeMargin", 0.2],
        ["tongueBlade", 0.1],
      ],
      "jaw",
    );
    assert.deepEqual([...inside.joints].sort(), [
      "leftTongueBladeMargin",
      "rightTongueBladeMargin",
      "tongueBlade",
      "tongueTip",
    ]);
    const lone = truncateAndNormalizeWeights(
      [...tied.slice(0, 4), ["rightTongueBladeMargin", 0.01]],
      "jaw",
    );
    assert.equal(lone.joints[3], "leftTongueBladeMargin");
    const even = truncateAndNormalizeWeights(
      tied.map(([joint]): [AutoMovieSkinJoint, number] => [joint, 0.2]),
      "jaw",
    );
    assert.equal(new Set(even.joints).size, 4);
  });

  test("gives a row without weight to the named joint", (): void => {
    for (const row of [[], [["tongueTip", 0]]] as const) {
      const { joints, weights } = truncateAndNormalizeWeights(row, "jaw");
      assert.deepEqual([joints[0], weights], ["jaw", [1, 0, 0, 0]]);
    }
  });

  test("keeps unused padding slots strictly zero under IEEE-754 rounding residue", (): void => {
    // 0.5 + (0.5 - 2^-54) rounds to 1.0 in binary64, so 1 - w0 - w1 = 2^-54 > 0.
    // Slot 2 and slot 3 are inactive padding and must remain exact 0.
    const twoRows: readonly (readonly [AutoMovieSkinJoint, number])[] = [
      ["rightIndexProximal", 0.5],
      ["rightIndexIntermediate", 0.5 - 5.551115123125783e-17],
    ];
    const truncTwo: ReturnType<typeof truncateAndNormalizeWeights> =
      truncateAndNormalizeWeights(twoRows, "hips");
    assert.equal(truncTwo.weights[2], 0);
    assert.equal(truncTwo.weights[3], 0);
    assert.ok(truncTwo.weights[0] >= truncTwo.weights[1]);
    assert.ok(Math.abs(truncTwo.weights[0] + truncTwo.weights[1] - 1) <= 1e-15);

    // Three equal influences: slot 3 is inactive padding and must stay exact 0.
    const threeRows: readonly (readonly [AutoMovieSkinJoint, number])[] = [
      ["rightIndexProximal", 1 / 3],
      ["rightIndexIntermediate", 1 / 3],
      ["rightIndexDistal", 1 / 3],
    ];
    const truncThree: ReturnType<typeof truncateAndNormalizeWeights> =
      truncateAndNormalizeWeights(threeRows, "hips");
    assert.equal(truncThree.weights[3], 0);
    assert.ok(
      Math.abs(truncThree.weights[0] + truncThree.weights[1] + truncThree.weights[2] - 1) <= 1e-15,
    );
  });
});
