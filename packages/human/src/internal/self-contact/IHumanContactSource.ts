import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import type { IHumanContactTrace } from "./IHumanContactTrace";

/** Same-generation producer lookup. Release after cold inspection. */
export interface IHumanContactSource {
  readonly prepared: IAutoMovieHumanPreparedSkin;
  /** Drop the borrowed mesh, occurrence reader and compaction map. */
  release(): void;
  body(triangle: number): IHumanContactTrace["producer"];
}
