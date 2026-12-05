import type { IAutoMovieConstructionPortLoop, IAutoMovieHumanF1 } from "@automovie/interface";

import { humanF1Assemble } from "./humanF1Assemble";

/**
 * The nose's port on the trunk's chart: the nose's own rail curve as the
 * trunk's chart sees it, each point's height above the axis's foot and its
 * phase about the axis, pushed out by the margin, as the armscye's loop is
 * the arm's ring. Its phase is read as millimetres at the ring's mean
 * distance from the trunk's axis.
 *
 * @param placed The figure's families at a pose; absent, the reference pose.
 */
export function humanF1Nostril(
  placed: IAutoMovieHumanF1.IAssembly = humanF1Assemble(),
): IAutoMovieConstructionPortLoop {
  return placed.roots.nose;
}
