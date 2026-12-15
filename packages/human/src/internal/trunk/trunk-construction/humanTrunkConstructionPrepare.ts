import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanBranchEvent,
  IAutoMovieHumanTrunkConstruction,
  IAutoMovieHumanTrunkInputs,
  IAutoMovieHumanTrunkSolution,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanTrunkSolverSolve } from "../trunk-solver/humanTrunkSolverSolve";

/**
 * Prepare the same solve and metadata without constructing legacy chains.
 */
export function humanTrunkConstructionPrepare(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanTrunkInputs,
  floor: number,
  original?: IAutoMovieHumanTrunkConstruction.IPrepareOriginal,
): IAutoMovieHumanTrunkConstruction.IPlacement {
  const neck: IAutoMovieLoftChain | undefined =
    original === undefined
      ? calibration.chains.find(
          (c: IAutoMovieLoftChain): boolean => c.name === "head",
        )
      : undefined;
  if (neck === undefined && original === undefined)
    throw new Error("A trunk stands under the neck chain `head`");

  const solution: IAutoMovieHumanTrunkSolution =
    humanTrunkSolverSolve({
      inputs,
      stature: calibration.stature,
      crotch: floor,
      ...(original === undefined
        ? { neck }
        : { neckBoundary: original.seat, rawNeck: original.raw }),
    });
  return {
    solution,
    calibration: {
      ...calibration,
      trunk: solution.landmarks,
      diagnostics: [
        ...(calibration.diagnostics ?? []),
        ...solution.diagnostics,
      ],
      events: calibration.events.map(
        (e: IAutoMovieHumanBranchEvent): IAutoMovieHumanBranchEvent =>
          e.parent === "trunk" && e.direction === "down"
            ? {
                ...e,
                shared: true,
                splits: [
                  { child: "leg.right", arcs: [[Math.PI, 2 * Math.PI]] },
                  { child: "leg.left", arcs: [[0, Math.PI]] },
                ],
              }
            : e,
      ),
    },
  };
}
