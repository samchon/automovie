import type {
  IAutoMovieHumanArmRootArc,
  IAutoMovieHumanTrunkGuides,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { HUMAN_TRUNK_GUIDES_KNOT } from "../trunk-guides/HUMAN_TRUNK_GUIDES_KNOT";
import { HUMAN_TRUNK_GUIDES_ORDER } from "../trunk-guides/HUMAN_TRUNK_GUIDES_ORDER";
import { HUMAN_TRUNK_GUIDES_SECTORS } from "../trunk-guides/HUMAN_TRUNK_GUIDES_SECTORS";
import { humanTrunkQuadrantArclength } from "../trunk-quadrant/humanTrunkQuadrantArclength";
import { humanTrunkQuadrantPhase } from "../trunk-quadrant/humanTrunkQuadrantPhase";

/**
 * The speed of every guide of the left side, mm per radian.
 *
 * @param s The section.
 * @param arc The arm's arc, which replaces the two flank sectors; absent, the torso's own flanks.
 * @returns One speed per guide, midline to midline.
 */
export function humanTrunkRingSpeeds(
  s: IAutoMovieHumanTrunkSection,
  arc?: IAutoMovieHumanArmRootArc,
): number[] {
  const rates: number[] = HUMAN_TRUNK_GUIDES_SECTORS.map(
    (sector: IAutoMovieHumanTrunkGuides.ISector, i: number): number => {
      const [a, b]: [number, number] = sector.shares(s);
      const span: number = humanTrunkQuadrantPhase(
        HUMAN_TRUNK_GUIDES_KNOT[
          HUMAN_TRUNK_GUIDES_ORDER[i + 1]!
        ] -
          HUMAN_TRUNK_GUIDES_KNOT[HUMAN_TRUNK_GUIDES_ORDER[i]!],
      );
      const own: number =
        humanTrunkQuadrantArclength(s, sector.side, a, b) / span;

      // The arc's flank rates carry the torso's by its weight, so at the vault
      // the folds run at the torso's own speeds.
      if (arc !== undefined && (i === 2 || i === 3))
        return arc.torso * own + (1 - arc.torso) * arc.rates[i - 2]!;
      return own;
    },
  );

  const speeds: number[] = HUMAN_TRUNK_GUIDES_ORDER.map(
    (_: unknown, j: number): number =>
      j === 0
        ? rates[0]!
        : j === HUMAN_TRUNK_GUIDES_ORDER.length - 1
          ? rates[rates.length - 1]!
          : (rates[j - 1]! + rates[j]!) / 2,
  );

  // The arc's lateral guide stands on the arm's ellipse, where no torso
  // flank reaches: it runs at the arc's own speed, the mean of its two
  // sectors' path rates, while the axillary guides keep the torso's, so the
  // trunk's top ring still agrees with the ring outside the arc. At the
  // torso's speed a guide standing out at the abducted arm closed a long
  // chord slowly, and the arc drew two straight wings meeting at a beak
  // outside the arm (the shoulders' blades).
  if (arc !== undefined) speeds[3] = (arc.rates[0]! + arc.rates[1]!) / 2;
  return speeds;
}
