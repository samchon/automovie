import type { IMarchingConstructionEstimates } from "./IMarchingConstructionEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no
 * act reads and no band declares: `tube`, a bugle's tube diameter; `flare`,
 * its bell's depth.
 */
export const MARCHING_CONSTRUCTION_ESTIMATES: Readonly<IMarchingConstructionEstimates> = {
  tube: 0.013,
  flare: 0.06,
};
