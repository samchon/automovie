import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanGroupCurveCells } from "./IHumanGroupCurveCells";

/** A member's prepared translation: its cells and its offset at a second. */
export interface IHumanGroupTranslation extends IHumanGroupCurveCells {
  /** The displacement from the contact span's first second. */
  offset: (time: number) => IAutoMovieVector3;
}
