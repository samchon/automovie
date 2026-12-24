import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { RING_AIBA_SOURCE } from "./RING_AIBA_SOURCE";
import { RING_APRON } from "./RING_APRON";
import { RING_ROPE } from "./RING_ROPE";

/** The band of each free ring dimension. */
export const RING_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeRing.Dimension, IAutoMovieModelBand>>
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
  apron: AutoMovieArchetypeBand.metres(
    RING_APRON,
    RING_APRON,
    `${RING_AIBA_SOURCE}, canvas: 85 cm beyond the line of the ropes`,
  ),
  rope: AutoMovieArchetypeBand.metres(
    RING_ROPE,
    RING_ROPE,
    `${RING_AIBA_SOURCE}, ropes: 4 cm thick without the cover`,
  ),
};
