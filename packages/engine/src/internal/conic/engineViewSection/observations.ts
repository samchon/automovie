import type { IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

import type { Measured } from "./Measured";

/** Build the public observation records, keeping failed-source numbers. */
export function observations(value: Measured): IAutoMovieViewSection.ISection {
  return {
    box: value.box,
    shoulders: value.shoulders,
    guides: value.guides,
    conics: value.conics,
    knots: AutoMovieEngineViewConic.samples(value.conics),
    fullness: [0, 0, 0, 0],
    girth: value.girth,
    diagonals: [0, 0, 0, 0],
  };
}
