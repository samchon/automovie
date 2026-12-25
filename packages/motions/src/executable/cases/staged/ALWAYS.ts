import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

/** The weight of the person `a` stays over what bears it, from the first second to the last one. */
export const ALWAYS: AutoMovieMotionPassage.ICourse["balanced"] = [{ bodies: ["a"], from: "begin", to: null }];
