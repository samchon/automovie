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
 * @evidence contracts/common.md#principled-implementation Uses the unchanged solver inputs, neck and metadata projection. Production and the explicit legacy receiver share this actual solution.
 * @evidence contracts/common.md#clear-and-simple-design Separates placement from optional legacy chain materialization at their existing owner.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Omits no solver premise, diagnostic or landmark and supplies no alternative source or fake chain.
 * @evidence contracts/common.md#meaningful-documentation Names the placement-only result and the existing solver's separate reuse policy.
 * @evidence contracts/performance.md#efficient-algorithms Performs the existing solve/metadata work without the unused two legacy chain builds; no measured speedup is claimed.
 * @evidence contracts/performance.md#reuse-equivalent-work Returns the actual solution so later original builders need not depend on an implicit repeated solver-cache lookup.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The invocation owns its metadata and borrows the immutable solver result; no cache or process is introduced.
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
