import type { IHandholdEstimates } from "./IHandholdEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `run`, the overhead rail's length a strap hangs
 * from; `tape`, a strap's tape width and thickness.
 */
export const HANDHOLD_ESTIMATES: Readonly<IHandholdEstimates> = {
  run: 0.4,
  tape: 0.02,
};
