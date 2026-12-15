import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { ICartFigures } from "./ICartFigures";

/**
 * Keeps the read models that admit a fixed withers height, or every model
 * when the height is free. A model without a stated range is kept.
 */
export function fitCartModels(
  models:
    | Readonly<Partial<Record<AutoMovieArchetypeCart.Model, ICartFigures>>>
    | undefined,
  params: AutoMovieArchetypeCart.IParams,
): Readonly<Partial<Record<AutoMovieArchetypeCart.Model, ICartFigures>>> | undefined {
  const withers: number | undefined = params.withersHeight;
  if (models === undefined || withers === undefined) return models;
  return Object.fromEntries(
    Object.entries(models).filter(([name]: [string, unknown]): boolean => {
      const band: IAutoMovieArchetypeBand | undefined = Object.entries(
        AutoMovieArchetypeCart.MODELS.ranges,
      ).find(([known]: [string, unknown]): boolean => known === name)?.[1]
        ?.withersHeight;
      return (
        band === undefined ||
        (band.minimum <= withers && withers <= band.maximum)
      );
    }),
  );
}
