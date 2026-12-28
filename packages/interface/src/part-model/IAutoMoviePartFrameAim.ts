import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Direction from a declared frame's own origin toward another port.
 *
 * A plain string names a sibling port on the same leaf or empty frame. An
 * {@link IAutoMoviePartRef} names a public port of a direct child occurrence in an
 * enclosing assembly. Coincident origins leave the direction undefined and produce a
 * finding.
 */
export interface IAutoMoviePartFrameAim {
  /** Target port whose origin defines the ray from this frame's origin. */
  readonly to: string | IAutoMoviePartRef;
}
