import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

/** One beat of a course, so many seconds after the beat before. What is not stated of it is left open. */
export function beat(name: string, arrives: number, more: Partial<Omit<AutoMovieMotionPassage.ICourse.IBeat, "name" | "arrives">> = {}): AutoMovieMotionPassage.ICourse.IBeat {
  return { name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [], ...more };
}
