
import { samples } from "../engineViewConic/samples";
import type { Measured } from "./Measured";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";

/** Build the public observation records, keeping failed-source numbers. */
export function observations(value: Measured): IAutoMovieViewSection.ISection {
  return {
    box: value.box,
    shoulders: value.shoulders,
    guides: value.guides,
    conics: value.conics,
    knots: samples(value.conics),
    fullness: [0, 0, 0, 0],
    girth: value.girth,
    diagonals: [0, 0, 0, 0],
  };
}
