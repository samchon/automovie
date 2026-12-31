import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import type { IMassState } from "./IMassState";
import { joinActions } from "./joinActions";
import { massCentre } from "./massCentre";
import { sweepMassValues } from "./sweepMassValues";

/**
 * Tell where the common mass of some bodies is and how it moves.
 *
 * Missing rates count as zero. The bound weigher supplies any missing link masses.
 *
 * @param bodies Numbers of bodies that the pose has.
 */
export function massAt(
  passes: Pick<IPasses, "sweepTree">,
  staging: IAutoMovieResolvedStaging,
  pose: IAutoMovieResolvedPose,
  bodies: Iterable<number>,
): IAutoMovieStagingResult<IMassState>;
export function massAt(
  passes: Pick<IPasses, "sweepTree">,
  staging: IAutoMovieResolvedStaging,
  pose: IAutoMovieResolvedPose,
  bodies: Iterable<number>,
  demand: "centre",
): IAutoMovieStagingResult<Pick<IMassState, "mass" | "centre">>;
export function massAt(
  passes: Pick<IPasses, "sweepTree">,
  staging: IAutoMovieResolvedStaging,
  pose: IAutoMovieResolvedPose,
  bodies: Iterable<number>,
  demand?: "centre",
): IAutoMovieStagingResult<Pick<IMassState, "mass" | "centre">> {
  // A single probe needs only the prefix through its body. For a sparse
  // or reversed group keep that prefix for the rest of this request.
  const found = new Map<number, IAutoMovieResolvedPose.IBody>();
  let next = 0;
  const own: readonly IAutoMovieResolvedPose.IBody[] = Array.from(
    bodies,
    (body) => {
      const known = found.get(body);
      if (known) return known;
      while (next < pose.bodies.length) {
        const one = pose.bodies[next++]!;
        if (!found.has(one.body)) found.set(one.body, one);
        if (one.body === body) return one;
      }
      return found.get(body)!;
    },
  );
  if (demand === "centre") {
    const centres = sweepMassValues(passes, staging, own, "centre", (one) => one.centre!);
    return centres.success ? { success: true, value: massCentre(centres.value) } : centres;
  }
  const actions = sweepMassValues(passes, staging, own, "action", (one) => one.action!);
  return actions.success ? { success: true, value: joinActions(actions.value) } : actions;
}
