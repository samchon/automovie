import type { IAutoMovieModelElement } from "@automovie/interface";

import type { IHullSection } from "./IHullSection";
import { around } from "./around";

/** A hull's wall, open at the top: two sides, two chines and a flat bottom. */
export function declareHullWall(
  id: string,
  color: string,
  sections: readonly IHullSection[],
): IAutoMovieModelElement {
  return {
    id,
    shape: {
      type: "loft",
      outer: sections.map(({ z, outer }) => around(z, outer)),
      inner: sections.map(({ z, inner }) => around(z, inner)),
    },
    color,
  };
}
