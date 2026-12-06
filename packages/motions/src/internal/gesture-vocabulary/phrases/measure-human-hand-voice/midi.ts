import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/** Refuse a pitch outside the MIDI range 0 to 127. */
export function midi(axis: string, value: number): void {
  AutoMovieMotionHumanRefusal.Bound.integer(axis, value, 0);
  AutoMovieMotionHumanRefusal.Bound.within(axis, value, 0, 127);
}
