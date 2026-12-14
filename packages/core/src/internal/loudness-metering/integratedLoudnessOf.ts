import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { LOUDNESS_SUB_BLOCK } from "./LOUDNESS_SUB_BLOCK";
import { gatedLoudness } from "./gatedLoudness";

export function integratedLoudnessOf(
  state: ILoudnessMeterState,
): number | null {
  const blocks: number[] = [];
  if (state.frames < LOUDNESS_SUB_BLOCK * 4) {
    if (state.frames > 0) blocks.push(state.totalEnergy / state.frames);
  } else
    for (let index: number = 0; index + 4 <= state.subBlocks.length; ++index)
      blocks.push(
        (state.subBlocks[index]! +
          state.subBlocks[index + 1]! +
          state.subBlocks[index + 2]! +
          state.subBlocks[index + 3]!) /
          4,
      );
  return gatedLoudness(blocks);
}
