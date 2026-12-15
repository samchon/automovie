import type { AutoMovieArchetypeStageBladeProp } from "../../props/equipment/AutoMovieArchetypeStageBladeProp";

/**
 * Overall display length is measured along the prop's long axis.
 */
export const STAGE_BLADE_UNITS: Readonly<
  Record<AutoMovieArchetypeStageBladeProp.Dimension, "m">
> = {
  length: "m",
};
