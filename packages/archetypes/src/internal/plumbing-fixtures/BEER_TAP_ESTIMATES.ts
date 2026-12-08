import type { IBeerTapEstimates } from "./IBeerTapEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `plate`, the base plate's thickness; `body`, a
 * faucet body's diameter; `stud`, the lever stud's diameter.
 */
export const BEER_TAP_ESTIMATES: Readonly<IBeerTapEstimates> = {
  plate: 0.01,
  body: 0.025,
  stud: 0.01,
};
