import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

export function midi(axis: string, value: number): void {
  AutoMovieMotionHumanRefusal.Bound.integer(axis, value, 0);
  AutoMovieMotionHumanRefusal.Bound.within(axis, value, 0, 127);
}
