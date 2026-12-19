import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEars } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEars";

/** An ear measure over the height. */
const OVER_HEIGHT: IAutoMovieModelLaw<"measure" | "height"> = {
  terms: [{ factor: 1, powers: { measure: 1, height: -1 } }],
};

/** The plate's thickness: a tenth of the ear's width over the height. */
const PLATE: IAutoMovieModelLaw<"width" | "height"> = {
  terms: [{ factor: 0.1, powers: { width: 1, height: -1 } }],
};

/**
 * Ten-to-one planar proxy and the neutral splay are authored geometry, never
 * ear-tissue measurements or biological pose.
 */
export function profileEquineEarProfiles(
  height: number,
  length: number,
  width: number,
  direction: AutoMovieArchetypeQuadrupedEars.IProfile["direction"] = {
    x: 1,
    y: 1,
    z: 0,
  },
): AutoMovieArchetypeQuadrupedEars.IProfile {
  return {
    length: AutoMovieCoreModelCompiler.derive(OVER_HEIGHT, {
      measure: length,
      height,
    }),
    width: AutoMovieCoreModelCompiler.derive(OVER_HEIGHT, {
      measure: width,
      height,
    }),
    plateThickness: AutoMovieCoreModelCompiler.derive(PLATE, { width, height }),
    direction,
  };
}
