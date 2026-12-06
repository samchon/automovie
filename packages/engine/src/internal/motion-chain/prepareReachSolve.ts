import type { IAutoMovieMotionChain } from "@automovie/interface";

import type { IReacher } from "./IReacher";
import type { ISolve } from "./ISolve";
import { prepareSingle } from "./prepareSingle";
import { prepareTwoBone } from "./prepareTwoBone";
import { prepareFabrik } from "./prepareFabrik";
import { prepareCcd } from "./prepareCcd";

/**
 * Prepare the point solved alone by the chain's solver; a one-link chain by its
 * closed form whatever the solver.
 */
export function prepareReachSolve(
  reacher: IReacher,
  solver: IAutoMovieMotionChain.IMethod,
): ISolve {
  if (reacher.links.length === 1) return prepareSingle(reacher);
  if (solver.type === "twoBone") return prepareTwoBone(reacher);
  if (solver.type === "fabrik") return prepareFabrik(reacher, solver);
  return prepareCcd(reacher, solver);
}
