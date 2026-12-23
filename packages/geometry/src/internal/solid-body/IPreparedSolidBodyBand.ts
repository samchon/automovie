import type { IAutoMovieSolidSurface } from "@automovie/interface";

import type { ISolidBlendCarriedRail } from "../solid-blending/ISolidBlendCarriedRail";
import type { IAutoMovieSolidBlendChain } from "../../geometry/solid/IAutoMovieSolidBlendChain";

/** Admitted original and guided surfaces for a body's merge band. */
export interface IPreparedSolidBodyBand {
  blend: IAutoMovieSolidBlendChain.IBlend;
  blendSurface: IAutoMovieSolidSurface;
  carried: ISolidBlendCarriedRail | null;
  guidedSurface: IAutoMovieSolidSurface;
  rows: number;
}
