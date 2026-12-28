import type { AutoMovieModelUnit, IAutoMovieModelChoice } from "@automovie/interface";

/**
 * A choice that a size makes itself: one option where it is zero, the other where it is more.
 *
 * @param dimension The size, which the draw or a binding of the use states.
 * @param unit Its unit.
 * @param options Name of the option at zero and of the one above it.
 * @param source Why the thing differs between the two.
 */
export function zeroOrMore<Dimension extends string>(
  dimension: Dimension,
  unit: AutoMovieModelUnit,
  options: { readonly zero: string; readonly more: string },
  source: string,
): IAutoMovieModelChoice<Dimension> {
  const limit = (
    bounds: { readonly maximum: 0 } | { readonly maximum: null; readonly open: "minimum" },
  ) => ({
    limits: {
      [dimension]: { unit, required: true, minimum: 0, ...bounds, source },
    } as IAutoMovieModelChoice<Dimension>["options"][string]["limits"],
  });
  return {
    options: {
      [options.zero]: limit({ maximum: 0 }),
      [options.more]: limit({ maximum: null, open: "minimum" }),
    },
  };
}
