import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IContactWrench } from "./IContactWrench";
import type { ILevelFrame } from "./ILevelFrame";

/** What a motion asks of its contacts, in axes whose y the force does not point against. */
export interface ISupportQuestion {
  /** World origin for places in the level frame. Forces and moments only rotate. */
  readonly origin: IAutoMovieVector3;

  /** Leads into these axes and out of them. */
  readonly frame: ILevelFrame;

  /** What the contacts have to give about the centre of mass. */
  readonly asked: IContactWrench;

  /** The centre of mass, metres. */
  readonly centre: IAutoMovieVector3;

  /** A place on the line along which the whole force acts, metres. */
  readonly line: IAutoMovieVector3;

  /** The contacts with the same force, told at the height of that place. */
  readonly question: IBearingQuestion;
}
