import type { IAutoMovieContourLoft64 } from "../loft/IAutoMovieContourLoft64";
import type { IAutoMoviePlanContourSlabs64Ring } from "../loft/IAutoMoviePlanContourSlabs64Ring";
import type { IAutoMoviePreparedContourEvent64 } from "./IAutoMoviePreparedContourEvent64";

/**
 * Borrowed saved-section data for contour interval planning. The caller
 * supplies increasing cuts, aligned sampled ring lists and matching
 * declared/prepared event order from document preparation. Planning does not
 * clone or mutate these inputs.
 */
export interface IAutoMoviePlanContourSlabs64Props {
  /** Retained saved cuts in increasing order, aligned one-to-one with rings. */
  slices: readonly IAutoMoviePlanContourSlabs64Props.ISliceAddress[];

  /**
   * Borrowed sampled ring objects, first by cut and then by saved local loop
   * ordinal. Unsupported rings remain in place so addresses do not shift.
   */
  rings: IAutoMoviePlanContourSlabs64Ring[][];

  /**
   * Prepared event records aligned by index with declaredEvents; winding and
   * saved brackets guide group assignment.
   */
  events: IAutoMoviePreparedContourEvent64[];

  /**
   * Authored events retained after admission, aligned with events; explicit
   * mode requires each bracket to address adjacent retained cuts.
   */
  declaredEvents: readonly IAutoMovieContourLoft64.IEvent[];

  /**
   * Explicit adjacency when present, including an empty list. Missing/duplicate
   * intervals then become unsupported work rather than inferred matches;
   * undefined enables geometric same-winding correspondence.
   */
  intervals?: readonly IAutoMovieContourLoft64.IInterval[];
}

/** Address types for saved contour slab planning. */
export namespace IAutoMoviePlanContourSlabs64Props {
  /** Physical station of one retained section in the planning input. */
  export interface ISliceAddress {
    /** Saved cut in millimetres, compared by equality for interval and events. */
    y: number;
  }
}
