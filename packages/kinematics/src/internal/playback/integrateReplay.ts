import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";
import {
  AutoMoviePhysicsGarmentMotion as Garment,
  AutoMoviePhysicsSoftBody as Soft,
} from "@automovie/physics";

import type { IReplayInput } from "./IReplayInput";

/** @param below The solved garments under this one, from the next inward to the skin. */
export function integrateReplay(
  { domain, boundaries, worn }: Omit<IReplayInput, "under">,
  below: readonly Garment.ILayer[] = [],
): History {
  if (worn && domain.type === "indexed-cloth")
    return Garment.replay(domain, boundaries, worn, below);
  const result = Soft.prepareReplay(domain, boundaries);
  return result.success
    ? { success: true, value: result.value.history }
    : result;
}

type History = IAutoMovieResult<Soft.IHistory | Garment.IHistory, IAutoMovieConstraintError, null>;
