import type { IAutoMovieHumanLegBones, IAutoMovieHumanLegProximal, IAutoMovieHumanLegWalk, IAutoMovieHumanWalkPart, IAutoMovieResult, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanLegDistal } from "../../../generation/AutoMovieHumanLegDistal";
import { AutoMovieHumanSiteDefinition } from "../../../generation/AutoMovieHumanSiteDefinition";

import { reparent } from "./reparent";
import { source } from "./source";

export function define(
  name: string,
  bones: Pick<IAutoMovieHumanLegBones.IBones, "hip" | "knee" | "ankle">,
  law: IAutoMovieHumanLegWalk.ILaw,
  gap: number,
  parent?: IAutoMovieHumanLegProximal.IParent,
): IAutoMovieHumanLegWalk.IDefinition {
  const preparedResult: IAutoMovieResult<IAutoMovieHumanWalkPart.ISource> =
    source(name, bones, law, gap);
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
          detail: preparedResult.reason,
        },
      ],
    };
  const prepared: IAutoMovieHumanWalkPart.ISource = preparedResult.value;
  const base: IAutoMovieHumanLegWalk.IDefinition = {
    ...AutoMovieHumanSiteDefinition.of(prepared.input),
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
    base.distal = AutoMovieHumanLegDistal.retain(base.part, thigh.station);
  }
  return parent === undefined ? base : reparent(base, parent);
}
