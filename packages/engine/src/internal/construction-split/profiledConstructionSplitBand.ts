import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type {
  IAutoMovieResult,
  IAutoMovieConstructionBandProfile64,
  IAutoMovieConstructionSplitBand,
  IAutoMovieSolidSurface,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineSolidBlendChain } from "../../geometry/AutoMovieEngineSolidBlendChain";
import { AutoMovieEngineSolidChain } from "../../geometry/AutoMovieEngineSolidChain";
import type { IProfiledConstructionSplitBandMade } from "./IProfiledConstructionSplitBandMade";
import { constructionSplitBandSections } from "./constructionSplitBandSections";

export function profiledConstructionSplitBand(
  plain: IAutoMovieConstructionSplitBand.IStrip,
  profiles: readonly IAutoMovieConstructionBandProfile64[],
  normals: IAutoMovieSolidSurface,
): IAutoMovieResult<IAutoMovieConstructionSplitBand.IProfiled, IAutoMovieGeometryError, null> {
  const made: IProfiledConstructionSplitBandMade | null = AutoMovieEngineSolidBlendChain.strip(
    plain.chain.name,
    plain.columns,
    plain.outward,
    constructionSplitBandSections(
      plain.surface,
      plain.length,
      plain.loop.length,
      profiles,
      normals,
    ),
  );
  if (made === null)
    return refuseGeometry("construction", "the profiled strip has no positive span or no outward side");
  const surface: IAutoMovieSolidSurface | null =
    AutoMovieEngineSolidChain.surface(made.chain);
  if (surface === null)
    return refuseGeometry("construction", "the profiled strip chain carries no surface");
  return { success: true, value: { chain: made.chain, surface } };
}
