import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { ZERO } from "../world-axes/ZERO";

/**
 * A ridden hobble's frame: the hobble is posed in world coordinates.
 */
export const EQUINE_HOBBLE_WORLD: IAutoMovieTransform =
  AutoMovieArchetypeFrame.upright(ZERO);
