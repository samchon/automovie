import type {
  IAutoMovieModelAnchor,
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
export function declareStrings(
  count: number,
  nut: { at: IAutoMovieModelAnchor; span: number },
  bridge: { at: IAutoMovieModelAnchor; span: number },
): readonly IAutoMovieModelSite<`string${number}`>[] {
  const place = (
    end: { at: IAutoMovieModelAnchor; span: number },
    index: number,
  ): IAutoMovieModelAnchor => ({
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
