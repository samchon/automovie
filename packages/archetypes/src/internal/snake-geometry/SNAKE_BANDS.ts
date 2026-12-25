import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/** The adult corn snake's (Pantherophis guttatus) total length. */
export const SNAKE_BANDS: Readonly<
  Record<AutoMovieArchetypeSnake.DrawnDimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.76,
    1.22,
    {
      type: "web",
      title: "Florida Museum of Natural History, Florida Snake ID, Red Cornsnake",
      address: "https://www.floridamuseum.ufl.edu/florida-snake-id/snake/red-cornsnake/",
      reads: "most adults 30 to 48 in (76 to 122 cm) in total length",
    },
  ),
};
