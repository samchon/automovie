import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";

/** What one optional fitting adds to a wheelchair's declaration. */
export type IWheelchairFittings = Required<
  Pick<
    IAutoMovieModelDeclaration<
      AutoMovieArchetypeWheelchair.Affordance,
      AutoMovieArchetypeWheelchair.Dimension
    >,
    "parts" | "fits" | "connections" | "joints" | "sites"
  >
>;
