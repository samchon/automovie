import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { createLoudnessMeterState } from "./createLoudnessMeterState";
import { integratedLoudnessOf } from "./integratedLoudnessOf";

function state(fields: Partial<Pick<ILoudnessMeterState, "frames" | "totalEnergy" | "subBlocks">>): ILoudnessMeterState {
  return Object.assign(createLoudnessMeterState(2, 48_000, false), fields);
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

  test("asks both gates anew for a programme that is played louder", (): void => {
    // A loud block at -40.691 LUFS fades into one 36 dB lower. Raised by 6 dB the quiet one still
    // lies under the absolute gate of -70, raised by 20 dB it clears it and the relative one holds it back.
    const quiet: number = 1e-4 * 10 ** -3.6;
    const heard: ILoudnessMeterState = state({
      frames: 4800 * 8, subBlocks: [1e-4, 1e-4, 1e-4, 1e-4, quiet, quiet, quiet, quiet],
    });
    const plain: number = integratedLoudnessOf(heard)!;
    for (const decibels of [6, 20]) {
      const gain: number = 10 ** (decibels / 20);
      const played: ILoudnessMeterState = state({
        frames: heard.frames, subBlocks: heard.subBlocks.map((energy): number => energy * gain * gain),
      });
      assert.ok(Math.abs(integratedLoudnessOf(heard, gain)! - integratedLoudnessOf(played)!) < 1e-12);
      assert.ok(Math.abs(integratedLoudnessOf(heard, gain)! - plain - decibels) < 1e-12);
    }
    // A programme under the gate begins to count when it is played loud enough.
    const faint: ILoudnessMeterState = state({ frames: 4800 * 4, subBlocks: [1e-8, 1e-8, 1e-8, 1e-8] });
    assert.equal(integratedLoudnessOf(faint), null);
    assert.ok(Math.abs(integratedLoudnessOf(faint, 100)! + 40.691) < 1e-12);
  });
});
