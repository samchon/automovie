import type { IAutoMovieGeneratedCollisionProxy } from "./IAutoMovieGeneratedCollisionProxy";

/** The `recipe: "capsule-v1"` variant of `IAutoMovieGeneratedCollisionProxy`. */
export interface IAutoMovieGeneratedCollisionProxyCapsuleV1 {
  /** Capsule used by deterministic collision and mass queries. */
  recipe: "capsule-v1";

  /** Positive radius and cylindrical-body height in production meters. */
  parameters: IAutoMovieGeneratedCollisionProxy.ICapsuleV1Parameters;
}
