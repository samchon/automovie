import type { IAutoMovieHumanFootPart, IAutoMovieHumanSectionSource, IAutoMovieHumanSourceDefinition, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanConstructionView } from "../../../generation/AutoMovieHumanConstructionView";
import { AutoMovieHumanSiteDefinition } from "../../../generation/AutoMovieHumanSiteDefinition";

import { source } from "./source";

export function define(
  input: IAutoMovieHumanFootPart.IInput,
  base?: IAutoMovieHumanSourceDefinition,
): IAutoMovieHumanSourceDefinition {
  const declaration: IAutoMovieHumanSectionSource = source(input);
  const prepared: IAutoMovieHumanSourceDefinition =
    base ?? AutoMovieHumanSiteDefinition.of(declaration);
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
    view: AutoMovieHumanConstructionView.of(part, declaration.axis),
    diagnostics: prepared.diagnostics,
  };
}
