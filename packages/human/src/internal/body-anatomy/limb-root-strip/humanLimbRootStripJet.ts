import type { IAutoMovieHumanLimbRootStrip } from "@automovie/interface";

import { humanLimbRootStripCentralJet } from "./humanLimbRootStripCentralJet";

/**
 * The jet of a smooth curve along its run, read by central differences of its
 * points a step either side.
 *
 * @param at The curve's point at a run, mm.
 * @param run Where the jet is read, mm.
 * @param step Half the span the differences are read over, mm.
 * @returns The point and its first and second derivatives per mm.
 */
export function humanLimbRootStripJet(
  at: IAutoMovieHumanLimbRootStrip.JetAt,
  run: number,
  step: number,
): IAutoMovieHumanLimbRootStrip.IJet {
  return humanLimbRootStripCentralJet(
    at(run),
    at(run - step),
    at(run + step),
    step,
  );
}
