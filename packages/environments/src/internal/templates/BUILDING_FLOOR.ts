import type { IAutoMovieEnvironmentFinish } from "@automovie/interface";

import { AutoMovieEnvironmentFeature } from "../../primitives/AutoMovieEnvironmentFeature";

/**
 * The floors where the author states none, authored: darker than the walls so
 * that a picture tells them apart.
 */
export const BUILDING_FLOOR: Readonly<IAutoMovieEnvironmentFinish> =
  AutoMovieEnvironmentFeature.finish({ color: "#918575" });
