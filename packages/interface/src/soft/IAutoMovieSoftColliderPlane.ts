import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Half-space with an allowed outward side. */
export interface IAutoMovieSoftColliderPlane {
  /** Discriminator. */
  kind: "plane";

  /** Stable collider identity within the domain. */
  id: string;

  /** Outward normal of the allowed side; non-zero and need not be unit. */
  normal: IAutoMovieVector3;

  /** Particles are kept where `dot(normalize(normal), p) >= offset`. */
  offset: number;
}
