import type { IAutoMovieHumanF1, IAutoMovieHumanF1Placement, IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { resolve } from "./resolve";

export function assemble(
  pose?: IAutoMovieHumanF1Placement.IPose,
  chain?: readonly IAutoMovieHumanSegmentJoint[],
): IAutoMovieHumanF1.IAssembly {
  return resolve(pose, chain, true);
}
