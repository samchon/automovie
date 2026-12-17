import { compileSharedCarry } from "./compileSharedCarry";

/** Preserve the authored spine search in degrees and the first successful bilateral fit. */
export const prepareSharedCarry: ReturnType<typeof compileSharedCarry> =
  compileSharedCarry([8, 14, 20, 26]);
