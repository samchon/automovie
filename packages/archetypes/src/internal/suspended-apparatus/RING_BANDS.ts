import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeRing } from "../../gym/AutoMovieArchetypeRing";
import { RING_AIBA_SOURCE } from "./RING_AIBA_SOURCE";

/** The band of each free ring dimension. */
export const RING_BANDS: Readonly<
  Record<AutoMovieArchetypeRing.Dimension, IAutoMovieArchetypeBand>
> = {
  size: AutoMovieArchetypeBand.metres(
    6.1,
    6.1,
    `${RING_AIBA_SOURCE}, canvas: 6.10 m square inside the line of the ropes`,
  ),
  platform: AutoMovieArchetypeBand.metres(
    1,
    1,
    `${RING_AIBA_SOURCE}, poles: 230 cm in all and 130 cm above the canvas, so the canvas stands 100 cm high`,
  ),
  topRope: AutoMovieArchetypeBand.metres(
    1.3,
    1.3,
    `${RING_AIBA_SOURCE}, ropes: the four at 40, 70, 100 and 130 cm from the canvas`,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    800,
    2000,
    "the AIBA guide states no mass; an estimate",
    true,
  ),
};
