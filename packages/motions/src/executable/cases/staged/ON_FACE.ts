import type { IAutoMovieDirections } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";

/** Anywhere on a face, whose normal is its `+Y`, and neither in it nor off it. */
export const ON_FACE = { x: OPEN, y: ZERO, z: OPEN } as const satisfies IAutoMovieDirections;
