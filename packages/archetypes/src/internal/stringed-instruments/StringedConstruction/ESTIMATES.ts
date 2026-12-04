import type { IEstimates } from "./IEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no
 * act reads and no band declares: `neck`, a guitar neck's depth under the
 * soundboard's plane; `head`, its headstock's length; `scroll`, a violin's
 * pegbox and scroll length.
 */
export const ESTIMATES: Readonly<IEstimates> = {
  neck: 0.022,
  head: 0.19,
  scroll: 0.09,
};
