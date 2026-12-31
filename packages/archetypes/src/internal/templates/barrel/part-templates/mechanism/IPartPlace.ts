import type { IAutoMoviePartPort } from "@automovie/interface";

import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/** One mounting place of a member, laid in the frame of the whole model at rest. */
export interface IPartPlace {
  readonly at: PartPoint;

  /** Turn of its frame. Absent, it is that of the model. */
  readonly turn?: PartTurn;

  /** Which connections it takes. Absent, it carries another part. */
  readonly accepts?: IAutoMoviePartPort["accepts"];

  readonly fit?: IAutoMoviePartPort["fit"];
}
