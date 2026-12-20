import type { IAutoMovieConstraintError, IAutoMovieResult } from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import type { IReplayInput } from "./IReplayInput";

type History = IAutoMovieResult<Soft.IHistory, IAutoMovieConstraintError, null>;

export function integrateReplay({ domain, boundaries }: IReplayInput): History {
  const result = Soft.prepareReplay(domain, boundaries);
  return result.success ? { success: true, value: result.value.history } : result;
}
