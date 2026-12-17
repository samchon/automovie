import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Immutable Cartesian registration of one field part in the construction world. */
export interface IConstructionFieldFrame {
  /** Local origin in world metres. */
  readonly origin: Readonly<AutoMovieVector3Tuple>;
  /** Local unit axes in world coordinates. Both handednesses are admitted. */
  readonly x: Readonly<AutoMovieVector3Tuple>;
  readonly y: Readonly<AutoMovieVector3Tuple>;
  readonly z: Readonly<AutoMovieVector3Tuple>;
}
