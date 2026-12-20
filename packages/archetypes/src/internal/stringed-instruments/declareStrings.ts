import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

/**
 * The strings of an instrument on its back, each a `bar` along `string<n>` from
 * the bridge to the nut, evenly spaced at both ends with `string1` on the `-Z`
 * edge.
 *
 * @param count How many strings.
 * @param nut The nut's middle and the span of the outer strings there, metres.
 * @param bridge The same at the bridge or saddle, with `+Y` out of the strings.
 */
export function declareStrings<D extends string>(
  count: number,
  nut: IStringEnd<D>,
  bridge: IStringEnd<D>,
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<`string${number}`>, D>[] {
  const place = (
    end: IStringEnd<D>,
    index: number,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D> => ({
    ...end.at,
    spread: {
      index,
      count,
      course: { type: "line", along: "z", align: "center", length: end.span },
    },
  });
  return Array.from({ length: count }, (_, k) => ({
    id: `string${k + 1}` as const,
    kind: "bar",
    symmetry: "round",
    at: place(bridge, k),
    to: place(nut, k),
  }));
}

interface IStringEnd<D extends string> {
  at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;
  span: IAutoMovieModelDeclaration.IBind<number, D>;
}
