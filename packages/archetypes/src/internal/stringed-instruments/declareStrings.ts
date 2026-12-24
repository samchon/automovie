import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

/**
 * The strings of an instrument on its back, each a `bar` along `string<n>` from
 * the bridge to the nut, evenly spaced at both ends with `string1`, the highest,
 * on one edge.
 *
 * Seen from the body toward the nut with the strings up, a right-handed
 * instrument has it on the right, which is `+Z`.
 *
 * @param count How many strings.
 * @param nut The nut's middle and the span of the outer strings there, metres.
 * @param bridge The same at the bridge or saddle, with `+Y` out of the strings.
 * @param handed The player it is strung for; right-handed when absent.
 */
export function declareStrings<D extends string>(
  count: number,
  nut: IStringEnd<D>,
  bridge: IStringEnd<D>,
  handed: "right" | "left" = "right",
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
    at: place(bridge, handed === "right" ? count - 1 - k : k),
    to: place(nut, handed === "right" ? count - 1 - k : k),
  }));
}

interface IStringEnd<D extends string> {
  at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;
  span: IAutoMovieModelDeclaration.IBind<number, D>;
}
