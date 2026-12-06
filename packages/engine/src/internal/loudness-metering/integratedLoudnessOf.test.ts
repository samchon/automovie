import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { createLoudnessMeterState } from "./createLoudnessMeterState";
import { integratedLoudnessOf } from "./integratedLoudnessOf";

function state(fields: Partial<Pick<ILoudnessMeterState, "frames" | "totalEnergy" | "subBlocks">>): ILoudnessMeterState {
  return Object.assign(createLoudnessMeterState(2, false), fields);
}

describe("integratedLoudnessOf", (): void => {
  test("reads a programme shorter than one 400 ms block as a single block", (): void => {
    assert.equal(integratedLoudnessOf(state({ frames: 100, totalEnergy: 100 })), -0.691);
    assert.equal(integratedLoudnessOf(state({})), null);
  });

  test("overlaps four sub-blocks per gating block with a one sub-block hop", (): void => {
    // Blocks: (1+1+1+1)/4 = 1 and (1+1+1+0)/4 = 0.75; both pass both gates.
    const loudness: number = integratedLoudnessOf(state({ frames: 4800 * 5, subBlocks: [1, 1, 1, 1, 0] }))!;
    assert.ok(Math.abs(loudness - (-0.691 + 10 * Math.log10(0.875))) < 1e-12);
  });
});
