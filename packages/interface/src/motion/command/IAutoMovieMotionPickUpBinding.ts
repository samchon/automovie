import type { IAutoMovieMotionHumanActionContext } from "../human/action/IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanPickUp } from "../human/templates/interaction/IAutoMovieMotionHumanPickUp";
import type { IAutoMovieMotionHumanBinding } from "./IAutoMovieMotionHumanBinding";

/** The original pickup request before any stance, trajectory or grip fitting. */
export interface IAutoMovieMotionPickUpBinding {
  readonly type: "pickUp";
  readonly name: string;

  /** The actor's entry, live references and requested prop and grip. */
  readonly context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>;

  /** A missing or refused source with no preview never reads the cut policy. */
  readonly interrupts?: IAutoMovieMotionHumanBinding["interrupts"];
}
