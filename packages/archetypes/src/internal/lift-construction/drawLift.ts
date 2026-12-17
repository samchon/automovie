import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelBand,
  IAutoMovieModelConstraint,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { ELEVATOR_LEAF } from "../passenger-conveyance/ELEVATOR_LEAF";
import type { ILiftStop } from "./ILiftStop";

/**
 * A lift's own dimensions and what couples them: the gap clears the cab's
 * leaves, and neighbouring sills leave room for their doorways.
 */
export function drawLift(
  gap: number,
  landingDepth: number,
  stops: readonly ILiftStop[],
  doorHeight: number,
): AutoMovieArchetype.IAdmission<IAutoMovieModelDimensions> {
  const given = (value: number): IAutoMovieModelBand =>
    AutoMovieArchetypeBand.metres(value, value, "the author's value");
  return AutoMovieCoreModelCompiler.draw({
    family: "lift",
    units: Object.fromEntries([
      ["gap", "m"],
      ["landingDepth", "m"],
      ...stops.map(({ id }) => [`stops.${id}`, "m"]),
    ]),
    bands: {
      gap: given(gap),
      landingDepth: given(landingDepth),
      ...Object.fromEntries(
        stops.map(({ id, height }) => [`stops.${id}`, given(height)]),
      ),
    },
    constraints: [
      {
        terms: { gap: 1 },
        minimum: ELEVATOR_LEAF,
        reason: "the cab's door leaf slides inside the gap",
      },
      ...stops.slice(1).map(
        ({ id }, i): IAutoMovieModelConstraint => ({
          terms: { [`stops.${id}`]: 1, [`stops.${stops[i]!.id}`]: -1 },
          minimum: doorHeight,
          reason: "each stop's doorway ends below the next sill",
        }),
      ),
    ],
  });
}
