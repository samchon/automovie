import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { ITackForm } from "./ITackForm";

/**
 * The sizes of one piece for the draw, under the path by which its author states
 * them. A size without a range of its own is a positive length.
 *
 * @param piece The piece's name in `ITack`.
 * @param sizes Each size, or the size and what its range has otherwise.
 */
export function measureTack(
  piece: string,
  sizes: Readonly<
    Record<string, number | readonly [size: number, limit: Partial<IAutoMovieModelLimit>]>
  >,
): Required<Pick<ITackForm, "measures">> {
  return {
    measures: Object.fromEntries(
      Object.entries(sizes).map(([name, size]) => {
        const [value, limit] = typeof size === "number" ? [size, {}] : size;
        return [
          `tack.${piece}.${name}`,
          { value, limit: { ...LENGTH, ...limit } },
        ];
      }),
    ),
  };
}

const LENGTH: IAutoMovieModelLimit = {
  required: true,
  unit: "m",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Positive specimen measurement",
};
