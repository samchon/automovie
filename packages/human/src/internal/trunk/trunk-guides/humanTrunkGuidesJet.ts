import type { IAutoMovieArcLengthJet, IAutoMovieHumanTrunkGuides, IAutoMovieHumanTrunkSection } from "@automovie/interface";
import { humanTrunkQuadrantOnMidline } from "../trunk-quadrant/humanTrunkQuadrantOnMidline";
import { humanTrunkQuadrantOnQuadrant } from "../trunk-quadrant/humanTrunkQuadrantOnQuadrant";
import { HUMAN_TRUNK_GUIDES_SHARE } from "./HUMAN_TRUNK_GUIDES_SHARE";
import { humanTrunkQuadrantOnWidest } from "../trunk-quadrant/humanTrunkQuadrantOnWidest";


/**
 * A guide's jet in a section, by arclength in the direction of rising phase.
 *
 * @param s The section's measures.
 * @param folded Whether to add the crotch fold; sectors take the guides without it. The mid-axillary line has none.
 * @returns The guide's arclength jet.
 */
export function humanTrunkGuidesJet(
  guide: IAutoMovieHumanTrunkGuides.Guide,
  s: IAutoMovieHumanTrunkSection,
  folded: boolean = true,
): IAutoMovieArcLengthJet {
  switch (guide) {
    case "frontMidline":
      return humanTrunkQuadrantOnMidline(
        s,
        "front",
        HUMAN_TRUNK_GUIDES_SHARE.bustLine,
        folded,
      );
    case "bustLine":
      return humanTrunkQuadrantOnQuadrant(
        s,
        "front",
        HUMAN_TRUNK_GUIDES_SHARE.bustLine,
        folded,
      );
    case "anteriorAxillary":
      return humanTrunkQuadrantOnQuadrant(
        s,
        "front",
        s.anterior,
        folded,
      );
    case "midAxillary":
      return humanTrunkQuadrantOnWidest(
        s,
        s.anterior,
        HUMAN_TRUNK_GUIDES_SHARE.posteriorAxillary,
      );
    case "posteriorAxillary":
      return humanTrunkQuadrantOnQuadrant(
        s,
        "back",
        s.posterior ?? HUMAN_TRUNK_GUIDES_SHARE.posteriorAxillary,
        folded,
      );
    case "scapular":
      return humanTrunkQuadrantOnQuadrant(
        s,
        "back",
        HUMAN_TRUNK_GUIDES_SHARE.scapular,
        folded,
      );
    case "backMidline":
      return humanTrunkQuadrantOnMidline(
        s,
        "back",
        HUMAN_TRUNK_GUIDES_SHARE.scapular,
        folded,
      );
  }
}
