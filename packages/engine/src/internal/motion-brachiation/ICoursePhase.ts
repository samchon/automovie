import type { ICourseSample } from "./ICourseSample";

/** A swing or flight on its own clock. */
export interface ICoursePhase {
  end: number;
  at: (t: number) => ICourseSample;
}
