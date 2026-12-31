import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { touching } from "../contact-surfaces/touching";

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
): IAutoMovieModelDeclaration.IGroup<D> {
  type Scope = D | "{string}" | "{string.reverse}";
  const place = (end: IStringEnd<D>): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Scope> => ({
    ...end.at,
    spread: {
      index: { dimension: handed === "right" ? "{string.reverse}" : "{string}" },
      count,
      course: { type: "line", along: "z", align: "center", length: end.span },
    },
  });
  return {
    count: { name: "strings", value: count, least: 1, reason: "A string runs from the bridge to the nut." },
    index: "string",
    each: {
      sites: touching([{
        id: "string{string.number}",
        symmetry: "round",
        at: place(bridge),
        to: place(nut),
      }]),
    },
  };
}

interface IStringEnd<D extends string> {
  at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;
  span: IAutoMovieModelDeclaration.IBind<number, D>;
}
