import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";

/**
 * The least and the greatest read figure of one dimension over a kind's read
 * models, for a band that a model without that figure borrows from the models
 * with it, in the dimension's unit.
 */
export function spreadCartFigures(
  kind: AutoMovieArchetypeCart.Kind,
  dimension: AutoMovieArchetypeCart.Dimension,
): [number, number] {
  const figures: number[] = Object.values(
    AutoMovieArchetypeCart.MODELS.figures[kind] ?? {},
  )
    .map(
      (
        model:
          | Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>
          | undefined,
      ): number | undefined => model?.[dimension],
    )
    .filter(
      (figure: number | undefined): figure is number => figure !== undefined,
    );
  return [Math.min(...figures), Math.max(...figures)];
}
