import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

/** Whether a contact ends at another position than it begins. One that lasts no time is none. */
export function spansTime({ from, to }: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to">): boolean {
  return from !== to;
}
