import assert from "node:assert/strict";
import { test } from "vitest";

import { createSyntheticHumanConstructionParams } from "../../test/skin-rig/createSyntheticHumanConstructionParams";
import type { IHumanSkinPreparationSpec } from "./IHumanSkinPreparationSpec";
import { digestHumanSkinSpec } from "./digestHumanSkinSpec";

test("wire round trips preserve native detail, sided grid edits and the smallest collar row count", (): void => {
  const native: IHumanSkinPreparationSpec = {
    revision: "synthetic",
    specimenDigest: "sha256:" + "1".repeat(64),
    chord: 0.001,
    piecesChord: 0.001,
    construction: createSyntheticHumanConstructionParams(),
  };
  const reduced: IHumanSkinPreparationSpec = {
    ...native,
    grid: { left: { phases: 16 }, right: { phases: 32 } },
    mouthLod: { chord: 0.002, collarRows: 1, collarColumns: 4 },
  };
  const variants: IHumanSkinPreparationSpec[] = [
    native,
    reduced,
    { ...reduced, grid: { left: { phases: 32 }, right: { phases: 16 } } },
    { ...reduced, grid: { left: { phases: 16 }, right: { phases: 16 } } },
    { ...reduced, mouthLod: { ...reduced.mouthLod!, collarRows: 2 } },
    { ...reduced, grid: undefined },
    { ...reduced, mouthLod: undefined },
  ];
  const keys: Set<string> = new Set();
  for (const spec of variants) {
    const key: string = digestHumanSkinSpec(spec);
    const restored: IHumanSkinPreparationSpec = JSON.parse(JSON.stringify(spec));
    assert.equal(digestHumanSkinSpec(restored), key);
    keys.add(key);
  }
  assert.equal(keys.size, variants.length);
});
