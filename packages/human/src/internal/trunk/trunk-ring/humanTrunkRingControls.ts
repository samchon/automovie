import type {
  IAutoMovieHumanArmRootArc,
  IAutoMovieHumanTrunkAssembly,
  IAutoMovieHumanTrunkGuides,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkAssemblyControls } from "../trunk-assembly/humanTrunkAssemblyControls";
import { HUMAN_TRUNK_GUIDES_KNOT } from "../trunk-guides/HUMAN_TRUNK_GUIDES_KNOT";
import { HUMAN_TRUNK_GUIDES_ORDER } from "../trunk-guides/HUMAN_TRUNK_GUIDES_ORDER";
import { HUMAN_TRUNK_GUIDES_SECTORS } from "../trunk-guides/HUMAN_TRUNK_GUIDES_SECTORS";
import { humanTrunkGuidesJet } from "../trunk-guides/humanTrunkGuidesJet";
import { humanTrunkGuidesSector } from "../trunk-guides/humanTrunkGuidesSector";
import { HUMAN_TRUNK_RING_WEIGHTS } from "./HUMAN_TRUNK_RING_WEIGHTS";
import { humanTrunkRingSpeeds } from "./humanTrunkRingSpeeds";

/**
 * The section's controls, `[x_0 .. x_255, z_0 .. z_255]`.
 *
 * @param s The section's measures; with an arc, its anterior and posterior shares are the arc's.
 * @param arc The arm's arc, which replaces the anterior, lateral and posterior guides and the two flank sectors between them.
 * @returns The 256-control section.
 */
export function humanTrunkRingControls(
  s: IAutoMovieHumanTrunkSection,
  arc?: IAutoMovieHumanArmRootArc,
): number[] {
  const section: IAutoMovieHumanTrunkSection =
    arc === undefined
      ? s
      : { ...s, anterior: arc.anterior, posterior: arc.posterior };
  const v: number[] = humanTrunkRingSpeeds(section, arc);
  const guides: IAutoMovieHumanTrunkAssembly.IGuide[] =
    HUMAN_TRUNK_GUIDES_ORDER.map(
      (
        g: IAutoMovieHumanTrunkGuides.Guide,
        j: number,
      ): IAutoMovieHumanTrunkAssembly.IGuide => ({
        knot: HUMAN_TRUNK_GUIDES_KNOT[g],
        jet:
          arc !== undefined && j >= 2 && j <= 4
            ? arc.guides[j - 2]!
            : humanTrunkGuidesJet(g, section),
        speed: v[j]!,
      }),
    );
  const sectors: IAutoMovieHumanTrunkAssembly.Sector[] =
    HUMAN_TRUNK_GUIDES_SECTORS.map(
      (
        sector: IAutoMovieHumanTrunkGuides.ISector,
        j: number,
      ): IAutoMovieHumanTrunkAssembly.Sector => {
        if (arc !== undefined && j === 2) return arc.front([v[j]!, v[j + 1]!]);
        if (arc !== undefined && j === 3) return arc.back([v[j]!, v[j + 1]!]);

        return humanTrunkGuidesSector(sector, section, [
          v[j]!,
          v[j + 1]!,
        ], HUMAN_TRUNK_RING_WEIGHTS[j]);
      },
    );

  return humanTrunkAssemblyControls(guides, sectors);
}
