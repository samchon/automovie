import type { IAutoMovieConstraintError, IAutoMovieResult, IAutoMovieSoftBodyBoundarySample as Boundary } from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import type { IRetainedProps } from "../../performance/retainedProps/IRetainedProps";
import { integrateReplay } from "../../playback/integrateReplay";
import type { IGarmentKey } from "./IGarmentKey";

/**
 * Solve a staged material again over changed boundaries and read it at the given keys.
 * A worn garment keeps its body and the garments under it.
 *
 * @param fastened Closures that stay shut throughout, instead of the staged ones.
 */
export function replayBranch(
  { input, below }: NonNullable<ReturnType<NonNullable<IRetainedProps["materials"]>["get"]>>,
  schedule: Boundary[],
  keys: readonly IGarmentKey[],
  fastened?: readonly string[],
): IAutoMovieResult<readonly IGarmentKey[], IAutoMovieConstraintError, null> {
  const { domain, worn } = input;
  const result = integrateReplay({
    domain, boundaries: schedule,
    worn: worn && { ...worn, frames: worn.frames.slice(0, schedule.length), ...(fastened && { fastened }) },
  }, below);
  if (!result.success) return result;
  const replay = Soft.bindReplay(domain, result.value);
  return { success: true, value: keys.map(({ step, time }) => ({ step, time, positions: replay.positions(time) })) };
}
