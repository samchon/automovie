import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanBodyPreparation, IAutoMovieHumanBodySources, IAutoMovieHumanHeadLane, IAutoMovieHumanSkeletonLaw, IAutoMovieHumanTrunkSolution } from "@automovie/interface";
import { AutoMovieHumanSkeletonLaw } from "../../../generation/AutoMovieHumanSkeletonLaw";

export function complete(
  original: IAutoMovieHumanBodySources.IOriginal,
): IAutoMovieHumanBodyPreparation.IOutput {
  const head: IAutoMovieHumanHeadLane.IPrepared = original.headSource();
  const solution: IAutoMovieHumanTrunkSolution = original.trunkSolution();
  const standing: IAutoMovieHumanBodyCalibration = {
    stature: original.stature,
    chains: [],
    events: [],
    poles: [],
    apertures: [],
    eyes: head.eyes,
    head: head.landmarks,
    trunk: solution.landmarks,
    diagnostics: original.diagnostics,
  };
  const anatomy: IAutoMovieHumanSkeletonLaw.IOutput =
    AutoMovieHumanSkeletonLaw.complete(
      original.bodyAnatomy(),
      head,
      original.stature,
    );
  const boundary: ReturnType<
    IAutoMovieHumanBodySources.IOriginal["neckBoundary"]
  > = original.neckBoundary();
  return {
    ...original,
    ...original.common(),
    neckConnection: boundary.connection,
    seat: boundary.seat,
    head,
    standing,
    anatomy,
    trunkPlacement: { solution, calibration: standing },
  };
}
