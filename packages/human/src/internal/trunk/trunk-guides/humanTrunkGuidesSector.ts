import type {
  IAutoMovieHumanTrunkAssembly,
  IAutoMovieHumanTrunkGuides,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkQuadrantBetween } from "../trunk-quadrant/humanTrunkQuadrantBetween";
import type { humanTrunkQuadrantWeights } from "../trunk-quadrant/humanTrunkQuadrantWeights";
import { HUMAN_TRUNK_GUIDES_KNOT } from "./HUMAN_TRUNK_GUIDES_KNOT";
import { humanTrunkGuidesJet } from "./humanTrunkGuidesJet";

/**
 * A sector of a section: its jet at a phase between its guides' knots, per
 * radian (point, first and second derivatives), its guides' jets read once
 * without the crotch fold.
 *
 * @param s The section's measures.
 * @param speeds Its guides' speeds, mm per radian.
 * @returns The sector's jet function.
 */
export function humanTrunkGuidesSector(
  sector: IAutoMovieHumanTrunkGuides.ISector,
  s: IAutoMovieHumanTrunkSection,
  speeds: IAutoMovieHumanTrunkGuides.SectorSpeeds,
  basis?: (t: number) => ReturnType<typeof humanTrunkQuadrantWeights>,
): IAutoMovieHumanTrunkAssembly.Sector {
  const [a, b]: readonly [
    IAutoMovieHumanTrunkGuides.Guide,
    IAutoMovieHumanTrunkGuides.Guide,
  ] = sector.guides;

  return humanTrunkQuadrantBetween(
    s,
    sector.side,
    humanTrunkGuidesJet(a, s, false),
    humanTrunkGuidesJet(b, s, false),
    [HUMAN_TRUNK_GUIDES_KNOT[a], HUMAN_TRUNK_GUIDES_KNOT[b]],
    speeds,
    sector.folded,
    basis,
  );
}
