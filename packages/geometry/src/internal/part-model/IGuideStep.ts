import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One joint on the way from the first port of a guide to the second, read at rest.
 *
 * The steps of a way apply from the last to the first, so a point of the second port stands
 * at `steps[0] · steps[1] · … · point` as the first port sees it.
 */
export interface IGuideStep {
  /** Whether the joint turns about its line instead of sliding along it. */
  readonly turns: boolean;

  /** A point of the joint's line at rest. */
  readonly origin: IAutoMovieVector3;

  /** Unit direction of the joint's line at rest. */
  readonly axis: IAutoMovieVector3;

  /** Travel counted from rest, in degrees or metres. A joint without stops goes once round. */
  readonly range: readonly [number, number];
}
