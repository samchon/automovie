import type { IEstimates } from "./IEstimates";

/*
 * How createInstrument builds the instruments a marching column carries:
 * a side drum and a bugle.
 */
/**
 * The construction sizes no source read gives, metres, each an estimate no
 * act reads and no band declares: `tube`, a bugle's tube diameter; `flare`,
 * its bell's depth.
 */
export const ESTIMATES: Readonly<IEstimates> = {
  tube: 0.013,
  flare: 0.06,
};
