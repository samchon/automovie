import type { IValveEstimates } from "./IValveEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `run`, the pipe stub's length either side of the
 * valve as a share of the height; `rim`, the handwheel rim's thickness; `body`,
 * the bonnet's diameter as a share of the bore.
 */
export const VALVE_ESTIMATES: Readonly<IValveEstimates> = {
  run: 0.5,
  rim: 0.02,
  body: 1.4,
};
