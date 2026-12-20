import { AutoMovieGeometryViewParallelAxis } from "@automovie/geometry";
import type {
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanToePart,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanSiteDefinitionOf } from "../../calibration/site-definition/humanSiteDefinitionOf";
import { humanConstructionViewOf } from "../../construction/construction-view/humanConstructionViewOf";
import { humanResultReason } from "../../result/humanResultReason";
import { humanToePartSource } from "./humanToePartSource";

/**
 * Prepare the actual original once, leaving realization to the caller.
 */
export function humanToePartDefine(
  input: IAutoMovieHumanToePart.IInput,
): IAutoMovieHumanToePart.IDefinition {
  const source: IAutoMovieHumanToePart.ISourceResult = humanToePartSource(
    input,
  );
  const declaration: IAutoMovieHumanToePart.ISource | null = source.value.source;
  if (!source.success || declaration === null)
    return { part: null, view: null, diagnostics: source.value.diagnostics };
  const prepared: IAutoMovieHumanSourceDefinition =
    humanSiteDefinitionOf(declaration);
  if (prepared.part === null) return prepared;
  const axis = AutoMovieGeometryViewParallelAxis.create(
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
          detail: humanResultReason(axis),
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
    view: humanConstructionViewOf(part, declaration.axis),
  };
}
