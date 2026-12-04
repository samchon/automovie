import type { IAutoMovieTransform } from "@automovie/interface";

import type { Limbs } from "./Limbs";
import type { Goals } from "./Goals";
import type { IState } from "./IState";

/**
 * A prepared angle resolver shared by the public sampler and compatibility
 * adapter.
 */
export type Lowering = (
  root?: IAutoMovieTransform,
  limbs?: Limbs,
  axial?: Goals,
) => IState;
