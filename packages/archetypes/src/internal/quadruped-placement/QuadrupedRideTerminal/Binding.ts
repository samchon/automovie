import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IEnd } from "./IEnd";

/**
 * A limb's binding: its support for a terminal orientation, a lateral solve
 * and a support plane.
 */
export type Binding = (
  orientation: IAutoMovieQuaternion | undefined,
  lateral: boolean,
  normal?: IAutoMovieVector3,
) => IEnd;
