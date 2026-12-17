import type { AutoMovieArchetypeSwing } from "../../architecture/structure/AutoMovieArchetypeSwing";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { declareSwingSeat } from "./declareSwingSeat";

/** Compile the hanging seat of one swing. */
export function seatSwingArchetype(
  swing: Pick<
    AutoMovieArchetype<
      AutoMovieArchetypeSwing.Affordance,
      AutoMovieArchetypeSwing.Dimension
    >,
    "dimensions"
  >,
): AutoMovieArchetype<
  AutoMovieArchetypeSwing.SeatAffordance,
  AutoMovieArchetypeSwing.SeatDimension
> {
  return requireStockArchetype(
    AutoMovieArchetype.compile(
      declareSwingSeat(
        swing.dimensions as Readonly<
          Record<AutoMovieArchetypeSwing.Dimension, number>
        >,
      ),
    ),
  );
}
