import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

import type { IHumanTragionFrame } from "./IHumanTragionFrame";

/** Prepared constraints carried by Human layouts through neck and vault edits. */
export interface IHumanHeadLayout extends IAutoMovieHumanHeadLayout {
  /** Preserve the effective mandibular angles when refitting the tragion. */
  readonly mandibularAngles?: IAutoMovieHumanHeadPrior.IMandible;
  /** Absent when a caller supplies only the public geometric layout. */
  readonly tragionFrame?: IHumanTragionFrame;
}
