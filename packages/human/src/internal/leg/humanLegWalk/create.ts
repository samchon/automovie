import type { IAutoMovieHumanLegBones, IAutoMovieHumanLegProximal, IAutoMovieHumanLegWalk, IAutoMovieHumanSourceRealization } from "@automovie/interface";
import { AutoMovieHumanSiteViewPart } from "../../../generation/AutoMovieHumanSiteViewPart";

import { define } from "./define";

export function create(
  name: string,
  bones: Pick<IAutoMovieHumanLegBones.IBones, "hip" | "knee" | "ankle">,
  law: IAutoMovieHumanLegWalk.ILaw,
  gap: number,
  parent?: IAutoMovieHumanLegProximal.IParent,
): IAutoMovieHumanSourceRealization {
  return AutoMovieHumanSiteViewPart.loft(
    define(name, bones, law, gap, parent),
  );
}
