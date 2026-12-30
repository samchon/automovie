import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { WALKER_SOURCE } from "./WALKER_SOURCE";

/**
 * The band of each of a published walker's dimensions; its height is its
 * model's own handle height range, `WALKER_HANDLE_HEIGHTS`. Drive's 10210 and
 * 10211 roll on five-inch wheels in front and stand on plain feet behind.
 */
export const WALKER_BANDS: Readonly<
  Record<"width" | "wheelDiameter", IAutoMovieModelValue>
> = {
  width: AutoMovieArchetypeBand.value(
    "m",
    0.6096, // 24 in
    WALKER_SOURCE,
  ),
  wheelDiameter: AutoMovieArchetypeBand.value(
    "m",
    0.127, // 5 in
    WALKER_SOURCE,
  ),
};
