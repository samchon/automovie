import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeRacket.Dimension;
type Row = Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
>;

/** A shaft as thick as the head is deep. */
const SHAFT: Row = {
  neckRadius: scaled(0.5, quantity<Dimension>("thickness")),
};

/**
 * Sizes that follow the head's depth where the author measures none, by kind;
 * each share is authored.
 */
export const RACKET_LAWS: Readonly<Record<AutoMovieArchetypeRacket.Kind, Row>> =
  {
    tennis: {},
    badminton: SHAFT,
    squash: SHAFT,
    tableTennis: {
      rubberThickness: scaled(1 / 3, quantity<Dimension>("thickness")),
    },
    padel: SHAFT,
  };
