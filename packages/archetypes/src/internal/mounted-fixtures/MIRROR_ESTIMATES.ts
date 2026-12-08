import type { IMirrorEstimates } from "./IMirrorEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `panel`, a standing mirror's frame thickness;
 * `foot`, its feet's height.
 */
export const MIRROR_ESTIMATES: Readonly<IMirrorEstimates> = {
  panel: 0.03,
  foot: 0.04,
};
