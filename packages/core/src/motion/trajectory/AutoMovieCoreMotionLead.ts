import type { IAutoMovieMotionLead } from "@automovie/interface";

import { leadPrepare } from "../../internal/motion-lead/leadPrepare";

/**
 * Leads: an entity's root kept on its holder's path, for a horse led by its
 * rope, a dog on a leash or a cart pushed by its handles.
 */
export namespace AutoMovieCoreMotionLead {
  /**
   * Prepare the station kept behind a holder along the holder's own path.
   *
   * The holder's path is read once, at the engine's plan step from `from` to
   * `to`, and its arc length accumulated by the chord between consecutive knots
   * (exact for a path straight between knots, converging as the square of the
   * step otherwise). At a film second the led root lies where the path had
   * covered `distance` metres fewer than the holder has, found by bisection on
   * the monotone length table and linear interpolation between its knots; its
   * heading faces along the path there, about +Y, so the led body follows the
   * turns its holder walked. Before the holder has walked `distance`, the root
   * waits at the path's start, facing the first direction walked. Every read is
   * a pure function of the second.
   *
   * @param props The holder's path, the distance and the window.
   * @returns The led root reader.
   */
  export function prepare(
    props: IAutoMovieMotionLead.IStation,
  ): IAutoMovieMotionLead.IStationed {
    return leadPrepare(props);
  }
}
