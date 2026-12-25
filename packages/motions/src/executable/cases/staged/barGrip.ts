import type { AutoMovieBodySide } from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { grip } from "../../../internal/handling/grip";

/** `grip.bar` for a hand of the person `a` where nobody is named. */
export namespace barGrip {
  export interface IPlace extends Omit<grip.IBar, "body" | "side"> {
    readonly person?: string;
  }

  export function touch(side: AutoMovieBodySide, { person = "a", ...bar }: IPlace, span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">): AutoMovieMotionPassage.ICourse.IContact {
    return grip.barTouch({ ...bar, body: person, side }, span);
  }

  export function join(side: AutoMovieBodySide, { person = "a", ...bar }: IPlace): IAutoMovieMotionJoin {
    return grip.bar({ ...bar, body: person, side });
  }
}
