import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeRacket.Dimension;

/** What a racket has by the way its head joins its handle. */
interface IThroat {
  /** The sizes of the throat, and why it has each. */
  readonly sizes: Readonly<Partial<Record<Dimension, string>>>;

  /** What such a size is where nobody says; estimated. */
  readonly reference: Readonly<Partial<Record<Dimension, number>>>;

  /** What follows from another size where the author measures it not. */
  readonly laws: Readonly<
    Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
  >;
}

/**
 * Two arms with an opening between them, whose foot the author measures, or a
 * round shaft, as thick as the head is deep where nobody measures it.
 */
export const RACKET_THROATS: Readonly<
  Record<AutoMovieArchetypeRacket.Throat, IThroat>
> = {
  split: {
    sizes: {
      neckRadius: "The arms meet in a neck.",
      rimWidth: "An arm has a width.",
      shoulderAngle: "The arms leave the head's oval.",
    },
    reference: { rimWidth: 0.02, shoulderAngle: 45 },
    laws: {},
  },
  shaft: {
    sizes: { neckRadius: "A shaft has a thickness." },
    reference: {},
    laws: { neckRadius: scaled(0.5, quantity<Dimension>("thickness")) },
  },
};
