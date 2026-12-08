import type { IBinEstimates } from "./IBinEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `lid`, a dumpster lid's thickness; `bar`, a
 * handle's and a wheel's width.
 */
export const BIN_ESTIMATES: Readonly<IBinEstimates> = {
  lid: 0.03,
  bar: 0.03,
};
