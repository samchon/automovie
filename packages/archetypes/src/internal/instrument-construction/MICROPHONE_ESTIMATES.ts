import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/**
 * The microphone stand sizes no source read gives, metres, each an estimate:
 * the tubes' diameters, the legs' hub height, the tubes' overlap and the
 * clip's height.
 */
export const MICROPHONE_ESTIMATES: Readonly<AutoMovieArchetypeMicrophone.IEstimates> =
  {
    lower: 0.025,
    upper: 0.019,
    leg: 0.016,
    hub: 0.25,
    overlap: 0.1,
    clip: 0.04,
  };
