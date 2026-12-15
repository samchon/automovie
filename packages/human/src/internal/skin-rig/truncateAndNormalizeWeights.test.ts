import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieSkinJoint } from "@automovie/interface";

import type { IHumanSkinSlotTables } from "./IHumanSkinSlotTables";
import { packHumanSkinTop4Weights } from "./packHumanSkinTop4Weights";
import { prepareHumanSkinSlotTables } from "./prepareHumanSkinSlotTables";
import { swapSkinJointSide } from "./swapSkinJointSide";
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
    const binding = truncateAndNormalizeWeights(tied, "jaw");
    assert.deepEqual(binding.joints, [
      "tongueTip",
      "tongueBlade",
      "tongueBladeDorsum",
      "leftTongueBladeMargin",
    ]);
    assert.ok(Math.abs(binding.weights.reduce((a, b) => a + b) - 1) < 1e-15);
  });

  test("drops a pair of sides tied at the cut together, given the mirror", (): void => {
    const binding = truncateAndNormalizeWeights(tied, "jaw", swapSkinJointSide);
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

  test("keeps a pair both inside the cut, and a lone side, given the mirror", (): void => {
    const inside = truncateAndNormalizeWeights(
      [
        ["tongueTip", 0.5],
        ["leftTongueBladeMargin", 0.2],
        ["rightTongueBladeMargin", 0.2],
        ["tongueBlade", 0.1],
      ],
      "jaw",
      swapSkinJointSide,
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
      swapSkinJointSide,
    );
    assert.equal(lone.joints[3], "leftTongueBladeMargin");
  });

  test("packHumanSkinTop4Weights matches truncateAndNormalizeWeights within 1e-12 across ties, fallbacks and discarded mass", (): void => {
    const palette: AutoMovieSkinJoint[] = [
      "hips",
      "spine",
      "chest",
      "upperChest",
      "neck",
      "head",
      "jaw",
      "leftShoulder",
      "rightShoulder",
      "leftUpperArm",
      "rightUpperArm",
    ];
    const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map(
      palette.map((j: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [j, i]),
    );
    const tables: IHumanSkinSlotTables = prepareHumanSkinSlotTables(
      palette,
      paletteIndex,
      "hips",
    );
    const accumulated: Float64Array = new Float64Array(palette.length);
    const used: Int32Array = new Int32Array(palette.length);
    const entrySlots: Int32Array = new Int32Array(palette.length);
    const entryWeights: Float64Array = new Float64Array(palette.length);
    const outBones: number[] = [0, 0, 0, 0];
    const outWeights: number[] = [0, 0, 0, 0];

    const cases: readonly (readonly [AutoMovieSkinJoint, number][])[] = [
      [],
      [["spine", 1e-13]],
      [["chest", 0.3], ["spine", 0.7]],
      [
        ["rightShoulder", 0.2],
        ["leftShoulder", 0.2],
        ["upperChest", 0.2],
        ["chest", 0.2],
        ["neck", 0.2],
      ],
      [
        ["hips", 0.41],
        ["spine", 0.23],
        ["chest", 0.19],
        ["upperChest", 0.09],
        ["neck", 0.05],
        ["head", 0.03],
      ],
    ];
    for (const rows of cases) {
      let usedCount: number = 0;
      for (const [joint, weight] of rows) {
        const slot: number = paletteIndex.get(joint)!;
        if (accumulated[slot] === 0) used[usedCount++] = slot;
        accumulated[slot] = accumulated[slot]! + weight;
      }
      const discarded: number = packHumanSkinTop4Weights(
        accumulated,
        used,
        usedCount,
        tables,
        entrySlots,
        entryWeights,
        outBones,
        outWeights,
        0,
      );
      const expected = truncateAndNormalizeWeights(rows, "hips");
      for (let i: number = 0; i < accumulated.length; ++i)
        assert.equal(accumulated[i], 0);
      assert.deepEqual(
        outBones.map((slot: number): AutoMovieSkinJoint => palette[slot]!),
        expected.joints,
      );
      for (let k: number = 0; k < 4; ++k)
        assert.ok(Math.abs(outWeights[k]! - expected.weights[k]!) <= 1e-12);
      assert.ok(Math.abs(discarded - expected.discardedMass) <= 1e-12);
    }
  });
});
