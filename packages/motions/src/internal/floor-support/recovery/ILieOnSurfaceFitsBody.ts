import type {
  IAutoMovieBodyMeasure,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * What a surface's fit reads of a body.
 */

/**
 * The body's stature, upper arm radius and rest shoulders.
 */
export interface ILieOnSurfaceFitsBody {
  /**
   * The stature and the upper arm's radius, metres.
   */
  measure: Pick<IAutoMovieBodyMeasure, "stature" | "upperArmRadius">;

  /**
   * The rest joints, the shoulders among them, world metres.
   */
  rest: readonly (IAutoMovieVector3 | undefined)[];
}
