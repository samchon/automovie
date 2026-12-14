import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanLegBones,
  IAutoMovieHumanLegProximal,
  IAutoMovieHumanLegWalk,
  IAutoMovieHumanWalkPart,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanSiteDefinitionOf } from "../../calibration/site-definition/humanSiteDefinitionOf";
import { humanResultReason } from "../../result/humanResultReason";
import { humanLegDistalRetain } from "../leg-distal/humanLegDistalRetain";
import { humanLegWalkReparent } from "./humanLegWalkReparent";
import { humanLegWalkSource } from "./humanLegWalkSource";

/**
 * Prepare the actual leg family once; its retained distal interval serves the
 * foot while the full proximal source is separately assembled.
 */
export function humanLegWalkDefine(
  name: string,
  bones: Pick<IAutoMovieHumanLegBones.IBones, "hip" | "knee" | "ankle">,
  law: IAutoMovieHumanLegWalk.ILaw,
  gap: number,
  parent?: IAutoMovieHumanLegProximal.IParent,
): IAutoMovieHumanLegWalk.IDefinition {
  const preparedResult: IAutoMovieResult<IAutoMovieHumanWalkPart.ISource, IAutoMovieGeometryError, null> =
    humanLegWalkSource(name, bones, law, gap);
  if (!preparedResult.success)
    return {
      part: null,
      view: null,
      ankleStation: null,
      diagnostics: [
        {
          producer: `walk.${name}`,
          level: 2,
          contract: "axis",
          detail: humanResultReason(preparedResult),
        },
      ],
    };
  const prepared: IAutoMovieHumanWalkPart.ISource = preparedResult.value;
  const base: IAutoMovieHumanLegWalk.IDefinition = {
    ...humanSiteDefinitionOf(prepared.input),
    ankleStation: prepared.station(2, 1),
  };
  if (base.part !== null) {
    const thigh: IAutoMovieViewPart.IKnot | undefined =
      base.part.front.positive.knots.find(
        (k: IAutoMovieViewPart.IKnot): boolean => k.site === "thigh",
      );
    if (thigh === undefined)
      throw new Error(
        "The actual leg has no named thigh for its retained distal authority",
      );
    base.distal = humanLegDistalRetain(base.part, thigh.station);
  }
  return parent === undefined ? base : humanLegWalkReparent(base, parent);
}
