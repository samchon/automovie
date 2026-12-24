import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameOffset } from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionGrip } from "../../../templates/interaction/handling/AutoMovieMotionGrip";

/** `AutoMovieMotionGrip.thin` for the right hand of the person `a` where no other one is named. */
export function gripOf({ person = "a", side = "right", ...grip }: gripOf.IHand): IAutoMovieMotionJoin {
  return AutoMovieMotionGrip.thin({ ...grip, body: person, side });
}
export namespace gripOf {
  export interface IHand extends Omit<AutoMovieMotionGrip.IThin, "body" | "side"> {
    readonly person?: string;
    readonly side?: AutoMovieHumanSide;
  }

  /** Nothing gives way. */
  export const FIRM: IAutoMovieDirections = {};

  export function pinch(person: string, side: AutoMovieHumanSide): IAutoMovieFrameOffset.IShift {
    return AutoMovieMotionGrip.pads({ body: person, side });
  }

  /** That of the right hand of the person `a`. */
  export const PINCH: IAutoMovieFrameOffset.IShift = pinch("a", "right");
}
