import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/** Throw a hand voice refusal. */
export function refuse(props: IAutoMovieMotionHumanRefusal.IProps): never {
  throw new AutoMovieMotionHumanRefusal(props);
}
