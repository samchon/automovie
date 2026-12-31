import type {
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasTessellation64,
  IAutoMovieCanonicalBoundaryPhase64,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCurve } from "../curve/AutoMovieGeometryCurve";
import type { IAutoMovieBicubicAtlasRegistry64 } from "./IAutoMovieBicubicAtlasRegistry64";

const ATLAS_SIDES: readonly (readonly number[])[] = [
  [0, 1, 2, 3],
  [3, 7, 11, 15],
  [12, 13, 14, 15],
  [0, 4, 8, 12],
];

function makeRegistryInput(
  scale: number,
  liftZ: number = 0,
): IAutoMovieBicubicAtlasTessellation64.IInput {
  const ids: number[] = Array.from({ length: 16 }, (_, i: number): number => i);
  const controlsMm: AutoMovieVector3Tuple[] = ids.map(
    (id: number): AutoMovieVector3Tuple => [
      (id % 4) * scale,
      id === 5 || id === 6 || id === 9 || id === 10 ? liftZ * scale : 0,
      Math.floor(id / 4) * scale,
    ],
  );
  return {
    topologyDomain: "registry-test",
    controlsMm,
    patches: [{ id: "p0", controlIds: ids }],
    toleranceMm: 0.1 * scale,
    maxCells: 16,
    maxVerticesPerChunk: 64,
  };
}

describe("IAutoMovieBicubicAtlasRegistry64", (): void => {
  test("IResult.comparePhase enforces strict total order, breaks binary64 ties by exact dyadic keys, and preserves edit/undo parity", (): void => {
    const input = makeRegistryInput(1, 0);
    const plan = AutoMovieGeometryCurve.bicubicAtlasPlan64(input, ATLAS_SIDES);
    let patchReads: number = 0;
    const observedInput: IAutoMovieBicubicAtlasTessellation64.IInput = {
      ...input,
      patches: new Proxy(input.patches, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++patchReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const registry: IAutoMovieBicubicAtlasRegistry64.IResult =
      AutoMovieGeometryCurve.bicubicAtlasRegistry64(observedInput, plan);
    const readsAfterBuild: number = patchReads;
    assert.ok(readsAfterBuild > 0);

    // Distinct numeric values order cleanly; equal keys return 0 immediately.
    const low: IAutoMovieCanonicalBoundaryPhase64 = { key: "0x1p-2", value: 0.25 };
    const midA: IAutoMovieCanonicalBoundaryPhase64 = { key: "0x1p0", value: 1 };
    // Exact dyadic value 1 + 2^-54 rounds to binary64 1, so comparePhase must break the tie by key.
    const midB: IAutoMovieCanonicalBoundaryPhase64 = {
      key: "0x40000000000001p-54",
      value: 1,
    };
    const high: IAutoMovieCanonicalBoundaryPhase64 = { key: "0x3p-1", value: 1.5 };

    const ordered: readonly IAutoMovieCanonicalBoundaryPhase64[] = [low, midA, midB, high];
    for (let i: number = 0; i < ordered.length; ++i) {
      assert.equal(registry.comparePhase(ordered[i]!, ordered[i]!), 0);
      for (let j: number = i + 1; j < ordered.length; ++j) {
        assert.equal(registry.comparePhase(ordered[i]!, ordered[j]!), -1);
        assert.equal(registry.comparePhase(ordered[j]!, ordered[i]!), 1);
      }
    }

    // Equal keys with different exponents represent the same dyadic value and compare as 0.
    const eqLeft: IAutoMovieCanonicalBoundaryPhase64 = { key: "0x2p-1", value: 1 };
    assert.equal(registry.comparePhase(midA, eqLeft), 0);

    // Sorting reversed array restores deterministic canonical order without rereading inputs.
    const sorted = [high, midB, low, midA].sort(registry.comparePhase);
    assert.deepEqual(sorted, ordered);
    assert.equal(patchReads, readsAfterBuild);

    // Edit -> undo parity against fresh registry.
    const editedInput = makeRegistryInput(1, 2);
    const editedPlan = AutoMovieGeometryCurve.bicubicAtlasPlan64(editedInput, ATLAS_SIDES);
    const editedReg = AutoMovieGeometryCurve.bicubicAtlasRegistry64(editedInput, editedPlan);
    const restoredPlan = AutoMovieGeometryCurve.bicubicAtlasPlan64(makeRegistryInput(1, 0), ATLAS_SIDES);
    const restoredReg = AutoMovieGeometryCurve.bicubicAtlasRegistry64(makeRegistryInput(1, 0), restoredPlan);
    assert.ok(editedReg.edges.size > 0);
    assert.deepEqual(restoredReg.summary, registry.summary);
    assert.equal(restoredReg.comparePhase(midA, midB), registry.comparePhase(midA, midB));
  });
});
