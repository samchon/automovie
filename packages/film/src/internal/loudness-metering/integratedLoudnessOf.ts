import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { gatedLoudness } from "./gatedLoudness";

/**
 * The integrated loudness of what a meter has heard, or null below the gate.
 *
 * @param gain The factor by which all samples are played louder than they were
 *   heard. The weighting is linear, so each energy goes with its square, and only
 *   the gates have to be asked again.
 */
export function integratedLoudnessOf(
  state: ILoudnessMeterState,
  gain: number = 1,
): number | null {
  const power: number = gain * gain;
  const blocks: number[] = [];
  if (state.subBlocks.length < 4) {
    if (state.frames > 0)
      blocks.push((power * state.totalEnergy) / state.frames);
  } else
    for (let index: number = 0; index + 4 <= state.subBlocks.length; ++index)
      blocks.push(
        (power *
          (state.subBlocks[index]! +
            state.subBlocks[index + 1]! +
            state.subBlocks[index + 2]! +
            state.subBlocks[index + 3]!)) /
          4,
      );
  return gatedLoudness(blocks);
}
