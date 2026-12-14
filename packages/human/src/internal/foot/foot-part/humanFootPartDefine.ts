import type {
  IAutoMovieHumanFootPart,
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanSiteDefinitionOf } from "../../calibration/site-definition/humanSiteDefinitionOf";
import { humanConstructionViewOf } from "../../construction/construction-view/humanConstructionViewOf";
import { humanFootPartSource } from "./humanFootPartSource";

/**
 * Prepare the final original part; preserve every unmodified edge function
 * when dorsal-only stations are added. The optional base must be the
 * unmodified preparation of this same input.
 */
export function humanFootPartDefine(
  input: IAutoMovieHumanFootPart.IInput,
  base?: IAutoMovieHumanSourceDefinition,
): IAutoMovieHumanSourceDefinition {
  const declaration: IAutoMovieHumanSectionSource = humanFootPartSource(input);
  const prepared: IAutoMovieHumanSourceDefinition =
    base ?? humanSiteDefinitionOf(declaration);
  if (prepared.part === null || input.dorsal === undefined) return prepared;
  const part: IAutoMovieViewPart = {
    ...prepared.part,
    front: { ...prepared.part.front, positive: input.dorsal },
    stations: [
      ...new Set([
        ...prepared.part.stations,
        ...input.dorsal.knots.map(
          (knot: IAutoMovieViewPart.IKnot): number => knot.station,
        ),
      ]),
    ].sort((a: number, b: number): number => a - b),
  };
  return {
    part,
    view: humanConstructionViewOf(part, declaration.axis),
    diagnostics: prepared.diagnostics,
  };
}
