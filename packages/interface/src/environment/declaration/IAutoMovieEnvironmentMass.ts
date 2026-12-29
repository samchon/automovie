import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";

/** A building seen only from outside: one closed block without an interior. */
export interface IAutoMovieEnvironmentMass {
  /** Discriminator. */
  type: "mass";

  /** Its footprint. */
  outline: IAutoMovieEnvironmentOutline;

  /**
   * Height above the origin, metres.
   *
   * @exclusiveMinimum 0
   */
  height: number;

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;

  /**
   * Optional enclosed region paths whose volumes hollow this mass (#8838).
   */
  hollows?: readonly (readonly [string, ...string[]])[];
}
