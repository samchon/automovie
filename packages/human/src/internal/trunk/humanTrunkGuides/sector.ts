import type { IAutoMovieHumanTrunkAssembly, IAutoMovieHumanTrunkGuides, IAutoMovieHumanTrunkSection } from "@automovie/interface";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";

import { KNOT } from "./KNOT";
import { jet } from "./jet";

export function sector(
  sector: IAutoMovieHumanTrunkGuides.ISector,
  s: IAutoMovieHumanTrunkSection,
  speeds: IAutoMovieHumanTrunkGuides.SectorSpeeds,
): IAutoMovieHumanTrunkAssembly.Sector {
  const [a, b]: readonly [
    IAutoMovieHumanTrunkGuides.Guide,
    IAutoMovieHumanTrunkGuides.Guide,
  ] = sector.guides;

  return AutoMovieHumanTrunkQuadrant.between(
    s,
    sector.side,
    jet(a, s, false),
    jet(b, s, false),
    [KNOT[a], KNOT[b]],
    speeds,
    sector.folded,
  );
}
