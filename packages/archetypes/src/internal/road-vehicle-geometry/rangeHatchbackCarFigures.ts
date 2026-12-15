import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_MODELS } from "./CAR_MODELS";

/**
 * The least and the greatest of the hatchbacks' read grades' figures of one
 * dimension, for a band a class whose models state none borrows.
 *
 * @param dimension The dimension.
 * @returns The least and the greatest figure.
 */
export function rangeHatchbackCarFigures(
  dimension: AutoMovieArchetypeCar.Dimension,
): [number, number] {
  const figures: number[] = Object.values(CAR_MODELS.figures.hatchback)
    .map(
      (
        model:
          | Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>
          | undefined,
      ): number | undefined => model?.[dimension],
    )
    .filter(
      (figure: number | undefined): figure is number => figure !== undefined,
    );
  return [Math.min(...figures), Math.max(...figures)];
}
