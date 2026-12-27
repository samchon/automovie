import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigLayout } from "./IRigLayout";

/** What a rig says of its own movement, with numbers in place of names. */
export interface IRigLaws extends Pick<
  IAutoMovieResolvedRig,
  "coordinates" | "couplings" | "shares"
> {
  /** Its links and coordinates in their order, for whoever reads a name in it. */
  readonly layout: IRigLayout;
}
