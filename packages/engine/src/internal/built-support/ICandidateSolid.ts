import type { IAutoMovieSubjectBox } from "@automovie/interface";

import type { IResolvedBody } from "./IResolvedBody";

/*
 * One solid a body fills, with the body that owns it.
 */
export interface ICandidateSolid {
  /*
   * Axis-aligned part box whose top is considered for support.
   */
  solid: IAutoMovieSubjectBox;

  /*
   * Body excluded when the subject would otherwise support itself.
   */
  owner: IResolvedBody;
}
