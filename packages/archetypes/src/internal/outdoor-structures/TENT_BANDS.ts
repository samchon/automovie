import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeTent } from "../../nature/AutoMovieArchetypeTent";
import { TENT_UNHCR } from "./TENT_UNHCR";

/** The band of each free dimension, by kind. */
export const TENT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeTent.Kind,
    Readonly<Record<AutoMovieArchetypeTent.Dimension, IAutoMovieArchetypeBand>>
  >
> = {
  reliefFamily: {
    width: AutoMovieArchetypeBand.metres(4, 4, TENT_UNHCR),
    ridge: AutoMovieArchetypeBand.metres(4, 4, TENT_UNHCR),
    centre: AutoMovieArchetypeBand.metres(2.2, 2.2, TENT_UNHCR),
    wall: AutoMovieArchetypeBand.metres(1.25, 1.4, TENT_UNHCR),
    base: AutoMovieArchetypeBand.metres(6.6, 6.6, TENT_UNHCR),
    endWidth: AutoMovieArchetypeBand.metres(1.4, 1.4, TENT_UNHCR),
    door: AutoMovieArchetypeBand.metres(1.4, 1.4, TENT_UNHCR),
    doorWidth: AutoMovieArchetypeBand.metres(1.3, 1.3, TENT_UNHCR),
    innerWidth: AutoMovieArchetypeBand.metres(1, 1, TENT_UNHCR),
    innerHeight: AutoMovieArchetypeBand.metres(1.75, 1.75, TENT_UNHCR),
    mass: AutoMovieArchetypeBand.of("kg", 49, 53, TENT_UNHCR),
  },
};
