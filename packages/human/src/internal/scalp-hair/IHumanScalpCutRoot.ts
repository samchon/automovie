import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Styled growth at one sampled root, before dispersion and emergence tilt. */
export interface IHumanScalpCutRoot {
  /**
   * Unit tangent-plane direction opposite the growth, the guide writer's
   * convention for the meridian toward the crown.
   */
  readonly tangent: AutoMovieVector3Tuple;

  /**
   * Share of the authored longest length at this root.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly factor: number;
}
