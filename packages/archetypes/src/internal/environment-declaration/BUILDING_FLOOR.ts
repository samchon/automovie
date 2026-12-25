import type { IAutoMovieEnvironmentFinish } from "@automovie/interface";

import { finishOf } from "./finishOf";

/**
 * The floors where the author states none, authored: darker than the walls so
 * that a picture tells them apart.
 */
export const BUILDING_FLOOR: Readonly<IAutoMovieEnvironmentFinish> =
  finishOf("#918575");
