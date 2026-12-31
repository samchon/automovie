import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

interface ISlantedBag {
  readonly prefix: string;
  readonly depth: IAutoMovieGarmentDeclaration.Coordinate;
  readonly sign: 1 | -1;
  readonly clear: IAutoMovieGarmentDeclaration.Coordinate;
}


/**
 * The lower corners of the bag of a slanted mouth, `pocketInnerLow` and `pocketOuterLow`. It
 * is as long as stated below the middle of the mouth, hangs down along the chart's `Y` and
 * narrows below the mouth to stay clear of the side seam.
 *
 * They read the mouth's ends `pocketTop` and `pocketEnd` and the corner `pocketBag`, up to
 * which the bag reaches toward the centre. The bag keeps at least the stated width below too.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the pocket bag of its
 *   chinos beyond the mouth, and its bottom that ends halfway to the side
 */
export function slantedBagPoints(
  { prefix, depth, sign, clear }: ISlantedBag,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const shifted = (shift: IAutoMovieGarmentDeclaration.Coordinate | undefined): IAutoMovieGarmentDeclaration.Coordinate | undefined =>
    shift === undefined ? undefined : scale(shift, sign);
  const of = (
    measure: "x" | "y",
    to: string,
    clearance?: IAutoMovieGarmentDeclaration.Coordinate,
  ): IAutoMovieGarmentDeclaration.Coordinate =>
    combine(clearance === undefined ? undefined : shifted(clearance), {
      measure,
      from: { x: 0, y: 0 },
      to: `${prefix}${to}`,
      times: 1,
    });
  const bounded = of("x", "pocketBag", clear);
  return [
    {
      type: "toward",
      id: `${prefix}pocketMiddle`,
      from: `${prefix}pocketEnd`,
      to: `${prefix}pocketTop`,
      fraction: 1 / 2,
    },
    {
      type: "shift",
      id: `${prefix}pocketBottom`,
      from: `${prefix}pocketMiddle`,
      degrees: -90,
      length: depth,
    },
    {
      type: "clamp",
      id: `${prefix}pocketOuterLow`,
      point: `${prefix}pocketBottom`,
      axis: "x",
      ...(sign === -1
        ? { maximum: bounded }
        : { minimum: bounded }),
    },
    {
      type: "point",
      id: `${prefix}pocketInnerLow`,
      x: of("x", "pocketBag"),
      y: of("y", "pocketOuterLow"),
    },
  ];
}

function combine(extra: IAutoMovieGarmentDeclaration.Coordinate | undefined, term: IAutoMovieGarmentDeclaration.IMeasure): IAutoMovieGarmentDeclaration.Coordinate {
  if (extra === undefined) return { at: 0, of: [term] };
  if (typeof extra === "number") return { at: extra, of: [term] };
  return {
    at: extra.at,
    ...(extra.plus === undefined ? {} : { plus: extra.plus }),
    of: [...(extra.of ?? []), term],
  };
}

function scale(value: IAutoMovieGarmentDeclaration.Coordinate, sign: 1 | -1): IAutoMovieGarmentDeclaration.Coordinate {
  if (typeof value === "number") return sign === 1 ? value : -value;
  if (sign === 1) return value;
  return {
    at: -value.at,
    ...(value.plus === undefined ? {} : {
      plus: Object.fromEntries(
        Object.entries(value.plus).map(([key, amount]) => [key, scaleAmount(amount, sign)]),
      ),
    }),
    ...(value.of === undefined ? {} : {
      of: value.of.map((term) => ({ ...term, times: scaleAmount(term.times, sign) })),
    }),
  };
}

function scaleAmount(amount: IAutoMovieGarmentDeclaration.Amount, sign: 1 | -1): IAutoMovieGarmentDeclaration.Amount {
  return typeof amount === "number" ? amount * sign : amount;
}
