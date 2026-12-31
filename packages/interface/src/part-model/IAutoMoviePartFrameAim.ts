import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Direction from a declared frame's own origin toward another port or space anchor.
 *
 * A plain string names a sibling port on the same leaf/empty frame or a public port of
 * the enclosing space. An {@link IAutoMoviePartRef} names a public port of a direct child
 * occurrence in an enclosing assembly or space. A non-empty tuple path names an anchor or
 * port inside the same space. Coincident origins leave the direction undefined and produce
 * a finding.
 */
export interface IAutoMoviePartFrameAim {
  /** Target port or space anchor path whose origin defines the ray from this frame's origin. */
  readonly to: string | IAutoMoviePartRef | readonly [string, ...string[]];
}
