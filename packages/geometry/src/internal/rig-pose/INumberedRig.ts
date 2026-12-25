import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * A rig with numbers in place of names, as far as a pose needs them.
 *
 * An admitted rig is one. Links stand after their parents and coordinates in the order of their
 * links, then the channels.
 */
export type INumberedRig = Pick<
  IAutoMovieResolvedRig,
  "rig" | "links" | "coordinates" | "couplings"
>;
