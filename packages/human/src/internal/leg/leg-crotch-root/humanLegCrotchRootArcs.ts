import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanBranchEvent,
  IAutoMovieHumanBranchSplit,
  IAutoMovieHumanLegCrotchRoot,
  IAutoMovieLoftChain,
} from "@automovie/interface";

/**
 * The trunk and the arcs of its bottom ring a leg takes.
 *
 * @param calibration Calibration holding `trunk` and its downward event.
 * @param side The leg's side.
 */
export function humanLegCrotchRootArcs(
  calibration: IAutoMovieHumanBodyCalibration,
  side: "left" | "right",
): IAutoMovieHumanLegCrotchRoot.IArcs {
  const trunk: IAutoMovieLoftChain = calibration.chains.find(
    (c: IAutoMovieLoftChain): boolean => c.name === "trunk",
  )!;
  const event: IAutoMovieHumanBranchEvent = calibration.events.find(
    (e: IAutoMovieHumanBranchEvent): boolean =>
      e.parent === "trunk" && e.direction === "down",
  )!;
  return {
    trunk,
    arcs: event.splits.find(
      (s: IAutoMovieHumanBranchSplit): boolean => s.child === `leg.${side}`,
    )!.arcs,
  };
}
