import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import type { IHumanContactTrace } from "./IHumanContactTrace";

/** Same-generation producer lookup. Release after cold inspection. */
export interface IHumanContactSource {
  readonly prepared: IAutoMovieHumanPreparedSkin;
  body(triangle: number): IHumanContactTrace["producer"];
}
