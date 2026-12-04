import type {
  IAutoMovieHumanLegReliefWindow,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import * as implementation from "../internal/leg/humanLegReliefWindow";

/**
 * The shared mathematics of the leg's relief windows: a named bump or hollow
 * in its own frame, with its own centre station and section angle, its own
 * extents and its own displacement axis, and a control net whose three outer
 * rings are zero, so its height, slope and curvature vanish at the window's
 * edge (rule J7) and it is C2 with the base wherever it stands.
 *
 * A window is declared in shares of the local radius (the section's girth over
 * 2 pi at its centre), so one declaration serves every person. The section
 * frame of the canonical left leg has `x` forward, `y` along the bone toward
 * the hip and `z` lateral; an axis is a unit direction in it, along which a
 * positive height moves the skin (a hollow is a positive height along the axis
 * that points into the leg).
 */
export namespace AutoMovieHumanLegReliefWindow {
  /** Controls across each direction of a window. */
  export const COUNT = implementation.COUNT;

  /**
   * A one-sided bump on [0, 1]: zero with zero slope at both ends, one at
   * `apex` with zero slope there, `(1 - r^2)^2` of the distance r from the
   * apex in each side's own length.
   */
  export function bump(u: number, apex: number): number {
    return implementation.bump(u, apex);
  }

  /**
   * The relief of a window on one leg.
   *
   * @param window The window's declaration.
   * @param input The joints and the local radius.
   * @returns The relief on the chart (station in mm, phase in radians) with its net scaled so the evaluated height at the centre is `height` radii.
   */
  export function create(
    window: IAutoMovieHumanLegReliefWindow.IWindow,
    input: IAutoMovieHumanLegReliefWindow.IInput,
  ): IAutoMovieLoftRelief {
    return implementation.create(window, input);
  }
}
