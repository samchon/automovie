import type { IModelCoursePlace } from "./IModelCoursePlace";

/** The copies on a line and the place one more step on. */
export interface IModelLinePlaces {
  readonly places: readonly IModelCoursePlace[];

  /** The end of the last copy's step, or `null` where the length has none. */
  readonly end: IModelCoursePlace | null;
}
