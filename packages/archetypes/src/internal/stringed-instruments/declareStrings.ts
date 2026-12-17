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
  return Array.from({ length: count }, (_, k) => {
    const share: number = k / (count - 1) - 0.5;
    return {
      id: `string${k + 1}` as const,
      kind: "bar",
      symmetry: "round",
      at: {
        ...bridge.at,
        offset: { ...bridge.at.offset, z: share * bridge.span },
      },
      to: { ...nut.at, offset: { ...nut.at.offset, z: share * nut.span } },
    };
  });
}
