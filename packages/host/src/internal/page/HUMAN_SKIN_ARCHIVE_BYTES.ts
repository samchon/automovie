import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";

/**
 * The most bytes one prepared skin archive may hold.
 *
 * An archive is read whole, so it must fit the memory budget. Node also reads
 * at most 2^31 - 1 bytes in one `read` or `readFile` call.
 */
export const HUMAN_SKIN_ARCHIVE_BYTES: number = Math.min(
  MEMORY_BUDGET_BYTES,
  2 ** 31 - 1,
);
