import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { INFUSION_STAND } from "./INFUSION_STAND";
import { INFUSION_STAND_SOURCE } from "./INFUSION_STAND_SOURCE";

/** The band of each dimension of the published infusion stand. */
export const INFUSION_STAND_BANDS: Readonly<
  { height: IAutoMovieModelBand } & Record<"diameter" | "width" | "mass", IAutoMovieModelValue>
> = {
  height: AutoMovieArchetypeDraw.band("m", 
    INFUSION_STAND.lowest,
    INFUSION_STAND.highest,
    INFUSION_STAND_SOURCE,
  ),
  diameter: AutoMovieArchetypeDraw.value(
    "m",
    INFUSION_STAND.leg,
    INFUSION_STAND_SOURCE,
  ),
  width: AutoMovieArchetypeDraw.value("m", 0.63, INFUSION_STAND_SOURCE),
  mass: AutoMovieArchetypeDraw.value("kg", 12, INFUSION_STAND_SOURCE),
};
