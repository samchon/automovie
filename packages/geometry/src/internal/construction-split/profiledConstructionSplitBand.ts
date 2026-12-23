import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { AutoMovieGeometrySolidBlendChain } from "../../geometry/solid/AutoMovieGeometrySolidBlendChain";

import { solidChainSurface } from "../solid-join/solidChainSurface";
import type { IProfiledConstructionSplitBandMade } from "./IProfiledConstructionSplitBandMade";
import { constructionSplitBandSections } from "./constructionSplitBandSections";
import type {
  IAutoMovieConstructionSplitBand,
} from "../../geometry/construction/IAutoMovieConstructionSplitBand";
import type {
  IAutoMovieConstructionBandProfile64,
} from "../../geometry/construction/IAutoMovieConstructionBandProfile64";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

export function profiledConstructionSplitBand(
  plain: IAutoMovieConstructionSplitBand.IStrip,
  profiles: readonly IAutoMovieConstructionBandProfile64[],
  normals: IAutoMovieSolidSurface,
): IAutoMovieResult<IAutoMovieConstructionSplitBand.IProfiled, IAutoMovieGeometryError, null> {
  const sections: ReturnType<typeof constructionSplitBandSections> =
    constructionSplitBandSections(
      plain.surface,
      plain.length,
      plain.loop.length,
      profiles,
      normals,
    );
  if (!sections.success) return sections;
  const made: IProfiledConstructionSplitBandMade | null = AutoMovieGeometrySolidBlendChain.strip(
    plain.chain.name,
    plain.columns,
    plain.outward,
    sections.value,
  );
  if (made === null)
    return refuseGeometry("construction", "the profiled strip has no positive span or no outward side");
  const surface = solidChainSurface(made.chain);
  if (!surface.success) return surface;
  return {
    success: true,
    value: { chain: made.chain, surface: surface.value },
  };
}
