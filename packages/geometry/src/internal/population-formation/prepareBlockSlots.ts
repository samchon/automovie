import type { IAutoMoviePopulationBlock } from "@automovie/interface";

/**
 * Read the slots of a population by the block that holds each. A slot beyond the
 * blocks' counts continues the last block.
 *
 * @param prepare Prepares a reader of the slots within one block.
 */
export function prepareBlockSlots<Args extends unknown[], Value>(
  blocks: readonly IAutoMoviePopulationBlock[],
  prepare: (
    block: IAutoMoviePopulationBlock,
  ) => (slot: number, ...args: Args) => Value,
): (slot: number, ...args: Args) => Value {
  const readers: ((slot: number, ...args: Args) => Value)[] = new Array(
    blocks.length,
  );
  const ends: Float64Array = new Float64Array(blocks.length);
  let total: number = 0;
  for (let i: number = 0; i < blocks.length; ++i) {
    const block: IAutoMoviePopulationBlock = blocks[i]!;
    total += block.count;
    ends[i] = total;
  }
  const last: number = blocks.length - 1;
  return (slot, ...args) => {
    let lo: number = 0;
    let hi: number = last;
    while (lo < hi) {
      const mid: number = lo + Math.floor((hi - lo) / 2);
      if (slot >= ends[mid]!) lo = mid + 1;
      else hi = mid;
    }
    const base: number = lo === 0 ? 0 : ends[lo - 1]!;
    readers[lo] ??= prepare(blocks[lo]!);
    const read = readers[lo]!;
    return read(slot - base, ...args);
  };
}
