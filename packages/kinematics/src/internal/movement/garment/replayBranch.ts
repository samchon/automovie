import type {
  IAutoMovieSoftBodyBoundarySample as Boundary,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import type { IRetainedProps } from "../../performance/retainedProps/IRetainedProps";
import type { IReplayInput } from "../../playback/IReplayInput";
import { integrateReplay } from "../../playback/integrateReplay";
import type { IGarmentBranch } from "./IGarmentBranch";
import type { IGarmentKey } from "./IGarmentKey";

/**
 * Solve a staged material again over changed boundaries and read it at the given keys.
 * A worn garment keeps its body and the garments under it.
 *
 * @param fastened Closures that stay shut throughout, instead of the staged ones.
 */
export function replayBranch(
  source: NonNullable<ReturnType<NonNullable<IRetainedProps["materials"]>["get"]>>,
  schedule: Boundary[],
  keys: readonly Pick<IGarmentKey, "step" | "time">[],
  fastened?: readonly string[],
): IAutoMovieResult<IGarmentBranch & { readonly solved: IGarmentBranch.ISolved }, IAutoMovieConstraintError, null> {
  const { input: { domain, worn, under }, below } = source;
  const input: IReplayInput = {
    domain,
    boundaries: schedule,
    ...(worn && { worn: { ...worn, frames: worn.frames.slice(0, schedule.length), ...(fastened && { fastened }) } }),
    ...(under && { under }),
  };
  const result = integrateReplay(input, below);
  if (!result.success) return result;
  const replay = Soft.bindReplay(domain, result.value);
  return {
    success: true,
    value: {
      keys: keys.map(({ step, time }) => ({
        step,
        time,
        positions: replay.positions(time),
      })),
      solved: { input, below, history: result.value },
    },
  };
}
