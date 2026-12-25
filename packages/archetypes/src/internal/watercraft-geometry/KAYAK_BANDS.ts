import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import { KAYAK_SOURCE } from "./KAYAK_SOURCE";

/** The Pungo 120's envelope, cockpit opening and bare hull mass. */
export const KAYAK_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeKayak.Dimension, IAutoMovieModelValue>>
> = {
  length: AutoMovieArchetypeBand.value("m", 3.66, KAYAK_SOURCE),
  beam: AutoMovieArchetypeBand.value("m", 0.74, KAYAK_SOURCE),
  depth: AutoMovieArchetypeBand.value("m", 0.33, KAYAK_SOURCE),
  cockpitLength: AutoMovieArchetypeBand.value("m", 1.45, KAYAK_SOURCE),
  cockpitWidth: AutoMovieArchetypeBand.value("m", 0.56, KAYAK_SOURCE),
  mass: AutoMovieArchetypeBand.value("kg", 22, KAYAK_SOURCE),
};
