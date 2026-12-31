import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { E } from "./E";
import type { Matter } from "./Matter";
import type { Site } from "./Site";
import { half } from "./half";
import { leafOf } from "./leafOf";
import { neg } from "./neg";

export function tubeLeaf(
  outer: E,
  inner: E,
  length: E,
  matter: Matter,
  options?: {
    readonly sites?: Readonly<Record<string, Site>>;
    readonly ports?: Readonly<Record<string, IAutoMoviePartLeaf.IPort>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  },
): IAutoMoviePartLeaf {
  const halfLen = half(length);
  return leafOf(
    {
      type: "tube",
      stations: [
        { y: neg(halfLen), outer, inner },
        { y: halfLen, outer, inner },
      ],
    },
    matter,
    options,
  );
}
