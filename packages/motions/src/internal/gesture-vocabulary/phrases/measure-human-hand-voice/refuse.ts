import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

export function refuse(props: IAutoMovieMotionHumanRefusal.IProps): never {
  throw new AutoMovieMotionHumanRefusal(props);
}
