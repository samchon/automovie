import type { ISkateboardEstimates } from "./ISkateboardEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `wheel`, a wheel's width; `baseplate`, a truck's
 * block along the deck.
 */
export const SKATEBOARD_ESTIMATES: Readonly<ISkateboardEstimates> = {
  wheel: 0.032,
  baseplate: 0.08,
};
