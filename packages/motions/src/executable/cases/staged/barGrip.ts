import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionGrip } from "../../../templates/interaction/handling/AutoMovieMotionGrip";

/** `AutoMovieMotionGrip.bar` for a hand of the person `a` where nobody is named. */
export namespace barGrip {
  export interface IPlace extends Omit<AutoMovieMotionGrip.IBar, "body" | "side"> {
    readonly person?: string;
  }

  export function touch(side: AutoMovieHumanSide, { person = "a", ...bar }: IPlace, span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">): AutoMovieMotionPassage.ICourse.IContact {
    return AutoMovieMotionGrip.barTouch({ ...bar, body: person, side }, span);
  }

  export function join(side: AutoMovieHumanSide, { person = "a", ...bar }: IPlace): IAutoMovieMotionJoin {
    return AutoMovieMotionGrip.bar({ ...bar, body: person, side });
  }
}
