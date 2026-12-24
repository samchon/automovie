import type { ICourseLine } from "./ICourseLine";

/** The line of a path through points, span by span. */
export interface IPathCourse extends ICourseLine {
  /** Way to the first place at which it turns back on itself, or `null`. */
  readonly back: number | null;
}
