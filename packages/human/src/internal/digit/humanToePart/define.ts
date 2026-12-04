import { AutoMovieEngineViewParallelAxis } from "@automovie/engine";
import type { IAutoMovieHumanSourceDefinition, IAutoMovieHumanToePart, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanConstructionView } from "../../../generation/AutoMovieHumanConstructionView";
import { AutoMovieHumanSiteDefinition } from "../../../generation/AutoMovieHumanSiteDefinition";

import { source } from "./source";

export function define(
  input: IAutoMovieHumanToePart.IInput,
): IAutoMovieHumanToePart.IDefinition {
  const declaration: IAutoMovieHumanToePart.ISourceResult = source(input);
  if (!declaration.success) {
    const { success: _success, ...failure } = declaration;
    return failure;
  }
  const prepared: IAutoMovieHumanSourceDefinition =
    AutoMovieHumanSiteDefinition.of(declaration);
  if (prepared.part === null) return prepared;
  const axis = AutoMovieEngineViewParallelAxis.create(
    declaration.origin,
    [0, 1, 0],
    [input.along[2], 0, -input.along[0]],
  );
  if (!axis.success)
    return {
      part: null,
      view: null,
      diagnostics: [
        ...prepared.diagnostics,
        {
          producer: `view.${input.name}`,
          level: 2,
          contract: "axis",
          detail: axis.reason,
        },
      ],
    };
  const part: IAutoMovieViewPart = {
    ...prepared.part,
    axis: axis.value,
    ...(input.vertical === undefined
      ? {}
      : {
          front: {
            positive: input.vertical.upper,
            negative: input.vertical.lower,
          },
          stations: [
            ...new Set([
              ...prepared.part.stations,
              ...input.vertical.height.knots.map(
                (knot: IAutoMovieViewPart.IKnot): number => knot.station,
              ),
            ]),
          ].sort((a: number, b: number): number => a - b),
        }),
  };
  return {
    ...prepared,
    part,
    origin: declaration.origin,
    view: AutoMovieHumanConstructionView.of(part, declaration.axis),
  };
}
