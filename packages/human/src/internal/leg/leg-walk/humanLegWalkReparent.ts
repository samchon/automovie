import type {
  IAutoMovieHumanLegProximal,
  IAutoMovieHumanLegWalk,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanConstructionViewOf } from "../../construction/construction-view/humanConstructionViewOf";
import { humanLegProximalCreate } from "../leg-proximal/humanLegProximalCreate";

/**
 * Author one actual trial from the immutable base preparation. Reusing that
 * base avoids solving the identical five tapes again for every parent trial.
 * A previous trial is not a new base and cannot accumulate shape changes.
 */
export function humanLegWalkReparent(
  base: IAutoMovieHumanLegWalk.IDefinition,
  parent: IAutoMovieHumanLegProximal.IParent,
): IAutoMovieHumanLegWalk.IDefinition {
  if (base.part === null) return base;
  const name: string = base.part.name;
  try {
    if (base.view === null || base.proximal !== undefined)
      throw new Error(
        "Proximal trial needs the unchanged base and its actual canonical view",
      );
    const thigh: IAutoMovieViewPart.IKnot | undefined =
      base.part.front.positive.knots.find(
        (site: IAutoMovieViewPart.IKnot): boolean => site.site === "thigh",
      );
    if (thigh === undefined)
      throw new Error(
        "Actual proximal leg source has no original public thigh station",
      );
    const frame: ReturnType<IAutoMovieViewPart["axis"]["at"]> =
      base.part.axis.at(thigh.station);
    const side: number = Math.sign(frame.origin[2] * frame.v[2]);
    if (side !== 1 && side !== -1)
      throw new Error(
        "Actual proximal leg source has no oriented lateral guide",
      );
    const proximal: IAutoMovieHumanLegProximal.IResult =
      humanLegProximalCreate(base.part, thigh.station, parent, side);
    const part: IAutoMovieViewPart = {
      ...base.part,
      side:
        side === 1
          ? { ...base.part.side, positive: proximal.outline }
          : { ...base.part.side, negative: proximal.outline },
      stations: [
        ...new Set([...base.part.stations, proximal.contact.station]),
      ].sort((a: number, b: number): number => a - b),
    };
    return {
      ...base,
      part,
      view: humanConstructionViewOf(part, base.view.axis),
      proximal: proximal.contact,
    };
  } catch (error) {
    return {
      part: null,
      view: null,
      ankleStation: base.ankleStation,
      diagnostics: [
        ...base.diagnostics,
        {
          producer: `walk.${name}.proximal`,
          level: 3,
          contract: "parent contact",
          detail: error instanceof Error ? error.message : String(error),
        },
      ],
    };
  }
}
