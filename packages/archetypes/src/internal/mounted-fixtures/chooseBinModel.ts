import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BIN_UNITS } from "./BIN_UNITS";

type Dimension = AutoMovieArchetypeBin.Dimension;

/**
 * One of a container's read models, or its author's own sizes.
 *
 * @param params The author's source and model.
 * @param models The figures of each read model.
 * @param sheet The sizes a maker's sheet gives.
 * @returns The choice, for an axis of the container's draw.
 */
export function chooseBinModel(
  params: Pick<AutoMovieArchetypeBin.IParams, "source" | "model">,
  models: Readonly<
    Record<string, Readonly<Partial<Record<Dimension, number>>>>
  >,
  sheet: readonly Dimension[],
): IAutoMovieModelChoice<Dimension> {
  return specimenChoice<Dimension>(
    params.source,
    {},
    BIN_UNITS,
    {
      top: {
        ...authoredLimit("m", "The lid lies over the body's upper edge."),
        minimum: "height",
      },
    },
    {
      fixes: sheet,
      choices: {
        model: {
          value: params.model,
          options: Object.fromEntries(
            Object.entries(models).map(([name, figures]) => [name, { figures }]),
          ),
        },
      },
    },
  );
}
