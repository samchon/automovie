import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";

/**
 * Flight widths in metres by occupancy class.
 *
 * `under50` is 0.914 m and is the seedless default. `over50` is 1.118 m.
 */
export const STAIRS_OCCUPANCIES: Readonly<
  Record<
    AutoMovieArchetypeStairs.Occupancy,
    IAutoMovieModelOption<AutoMovieArchetypeStairs.Dimension>
  >
> = {
  under50: { figures: { width: 0.914 } },
  over50: { figures: { width: 1.118 } },
};
