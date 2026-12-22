import type { IAutoMovieConstraintError, IAutoMovieResult } from "@automovie/interface";
import { AutoMoviePhysicsGarmentMotion as Garment, AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import type { IReplayInput } from "./IReplayInput";

type History = IAutoMovieResult<Soft.IHistory, IAutoMovieConstraintError, null>;

export function integrateReplay({ domain, boundaries, worn }: IReplayInput): History {
  if (worn && domain.type === "indexed-cloth") return Garment.replay(domain, boundaries, worn);
  const result = Soft.prepareReplay(domain, boundaries);
  return result.success ? { success: true, value: result.value.history } : result;
}
