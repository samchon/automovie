import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import type { IHumanTragionFrame } from "./IHumanTragionFrame";

/** Prepared constraints carried by Human layouts through neck and vault edits. */
export interface IHumanHeadLayout extends IAutoMovieHumanHeadLayout {
  /** Absent when a caller supplies only the public geometric layout. */
  readonly tragionFrame?: IHumanTragionFrame;
}
