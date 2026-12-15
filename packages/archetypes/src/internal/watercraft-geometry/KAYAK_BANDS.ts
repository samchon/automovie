import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeKayak } from "../../vehicles/water/AutoMovieArchetypeKayak";
import { KAYAK_SOURCE } from "./KAYAK_SOURCE";

/** Fixed Pungo 120 envelope, cockpit opening and bare hull mass. */
export const KAYAK_BANDS: Readonly<
  Record<AutoMovieArchetypeKayak.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(3.66, 3.66, KAYAK_SOURCE),
  beam: AutoMovieArchetypeBand.metres(0.74, 0.74, KAYAK_SOURCE),
  depth: AutoMovieArchetypeBand.metres(0.33, 0.33, KAYAK_SOURCE),
  cockpitLength: AutoMovieArchetypeBand.metres(1.45, 1.45, KAYAK_SOURCE),
  cockpitWidth: AutoMovieArchetypeBand.metres(0.56, 0.56, KAYAK_SOURCE),
  mass: AutoMovieArchetypeBand.of("kg", 22, 22, KAYAK_SOURCE),
};
