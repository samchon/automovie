import type { IAutoMovieVector3 } from "@automovie/interface";

/** A fixed spherical target an arrow can strike and stick in. */
export interface IArcheryFlightSphereTarget {
  /** Discriminant for spherical targets. */
  readonly kind: "sphere";

  /** Identifier reported on impact. */
  readonly id: string;

  /** Sphere centre, world metres. */
  readonly center: IAutoMovieVector3;

  /**
   * Positive sphere radius, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;
}
