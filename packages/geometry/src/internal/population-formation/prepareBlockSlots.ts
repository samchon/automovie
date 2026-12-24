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
  const rows = blocks.map((block) => ({
    count: block.count,
    read: prepare(block),
  }));
  return (slot, ...args) => {
    let within: number = slot;
    let at: number = 0;
    while (at + 1 < rows.length && within >= rows[at]!.count) {
      within -= rows[at]!.count;
      ++at;
    }
    return rows[at]!.read(within, ...args);
  };
}
