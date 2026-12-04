import type { IAutoMovieArcLengthJet, IAutoMovieHumanTrunkGuides, IAutoMovieHumanTrunkSection } from "@automovie/interface";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";

import { SHARE } from "./SHARE";

export function jet(
  guide: IAutoMovieHumanTrunkGuides.Guide,
  s: IAutoMovieHumanTrunkSection,
  folded: boolean = true,
): IAutoMovieArcLengthJet {
  switch (guide) {
    case "frontMidline":
      return AutoMovieHumanTrunkQuadrant.onMidline(
        s,
        "front",
        SHARE.bustLine,
        folded,
      );
    case "bustLine":
      return AutoMovieHumanTrunkQuadrant.onQuadrant(
        s,
        "front",
        SHARE.bustLine,
        folded,
      );
    case "anteriorAxillary":
      return AutoMovieHumanTrunkQuadrant.onQuadrant(
        s,
        "front",
        s.anterior,
        folded,
      );
    case "midAxillary":
      return AutoMovieHumanTrunkQuadrant.onWidest(
        s,
        s.anterior,
        SHARE.posteriorAxillary,
      );
    case "posteriorAxillary":
      return AutoMovieHumanTrunkQuadrant.onQuadrant(
        s,
        "back",
        s.posterior ?? SHARE.posteriorAxillary,
        folded,
      );
    case "scapular":
      return AutoMovieHumanTrunkQuadrant.onQuadrant(
        s,
        "back",
        SHARE.scapular,
        folded,
      );
    case "backMidline":
      return AutoMovieHumanTrunkQuadrant.onMidline(
        s,
        "back",
        SHARE.scapular,
        folded,
      );
  }
}
