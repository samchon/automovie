import type { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";

/**
 * Provisionally sets a burner height of 0.09 metres, bail wire diameter
 * of 0.003 metres and globe opacity of 0.15. The blended globe leaves
 * a staged emitter visible through the glass.
 */
export const LIGHT_LANTERN_ESTIMATES: Readonly<AutoMovieArchetypeLight.ILanternEstimates> =
  {
    fount: 0.09,
    wire: 0.003,
    globe: 0.15,
  };
