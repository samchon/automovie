import type { ModelCopyPlace } from "./ModelCopyPlace";

/** The copies of a repeat on its course. */
export interface IModelCourse {
  /** Where each copy stands; at least one. */
  readonly places: readonly ModelCopyPlace[];

  /** What follows the last copy: the first, one more step or nothing. */
  readonly after: "first" | ModelCopyPlace | null;
}
