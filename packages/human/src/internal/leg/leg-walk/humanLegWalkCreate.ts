import type {
  IAutoMovieHumanLegBones,
  IAutoMovieHumanLegProximal,
  IAutoMovieHumanLegWalk,
  IAutoMovieHumanSourceRealization,
} from "@automovie/interface";

import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";
import { humanLegWalkDefine } from "./humanLegWalkDefine";

/**
 * Build and loft one leg.
 *
 * @param name The chain's name, `leg.left` or `leg.right`.
 * @param bones The side's hip, knee and ankle centres
 *   (`AutoMovieHumanLegBones.of`, reflected for the right).
 * @param law Each public site's law by SITES, with optional named
 *   intermediate rows of that same retained source profile.
 * @param gap Widest spacing between layers, mm.
 * @returns The part, its loft and the diagnostics.
 */
export function humanLegWalkCreate(
  name: string,
  bones: Pick<IAutoMovieHumanLegBones.IBones, "hip" | "knee" | "ankle">,
  law: IAutoMovieHumanLegWalk.ILaw,
  gap: number,
  parent?: IAutoMovieHumanLegProximal.IParent,
): IAutoMovieHumanSourceRealization {
  return humanSiteViewPartLoft(
    humanLegWalkDefine(name, bones, law, gap, parent),
  );
}
