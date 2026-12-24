import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { RING_GUIDE } from "./RING_GUIDE";

/**
 * The amateur boxing body's ring guide, read.
 */
const RING_AIBA_SOURCE: string = "AIBA Ring Manufacturer Guide, 12 February 2014 (https://www.iba.sport/wp-content/uploads/2019/02/AIBA_RING_MANUFACTURER_GUIDE_12.02.2014.pdf)";

/** The band of each free ring dimension. */
export const RING_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeRing.Dimension, IAutoMovieModelBand>>
> = {
  size: AutoMovieArchetypeBand.metres(
    RING_GUIDE.size,
    RING_GUIDE.size,
    `${RING_AIBA_SOURCE}, canvas: 6.10 m square inside the line of the ropes`,
  ),
  platform: AutoMovieArchetypeBand.metres(
    RING_GUIDE.platform,
    RING_GUIDE.platform,
    `${RING_AIBA_SOURCE}, skirts: the canvas stands 100 cm high`,
  ),
  topRope: AutoMovieArchetypeBand.metres(
    Math.max(...RING_GUIDE.levels),
    Math.max(...RING_GUIDE.levels),
    `${RING_AIBA_SOURCE}, ropes: the four at 40, 70, 100 and 130 cm from the canvas`,
  ),
  apron: AutoMovieArchetypeBand.metres(
    RING_GUIDE.apron,
    RING_GUIDE.apron,
    `${RING_AIBA_SOURCE}, canvas: 85 cm beyond the line of the ropes`,
  ),
  postInset: AutoMovieArchetypeBand.metres(
    RING_GUIDE.postInset,
    RING_GUIDE.postInset,
    `${RING_AIBA_SOURCE}, poles: 35 cm inside the edge of the ring`,
  ),
  rope: AutoMovieArchetypeBand.metres(
    RING_GUIDE.rope,
    RING_GUIDE.rope,
    `${RING_AIBA_SOURCE}, ropes: 4 cm thick without the cover`,
  ),
};
