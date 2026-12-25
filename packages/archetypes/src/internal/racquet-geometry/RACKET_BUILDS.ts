import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeRacket.Dimension;

/** What a racket has by the way its head is built. */
interface IBuild {
  /** How the head joins the handle; none where a blade runs into it. */
  readonly throat: AutoMovieArchetypeRacket.Throat | undefined;

  /** The sizes of the parts that only this build has, and why each has one. */
  readonly sizes: Readonly<Partial<Record<Dimension, string>>>;

  /** What such a size, or the shoulder of its outline, is where nobody says. */
  readonly reference: Readonly<Partial<Record<Dimension, number>>>;

  /** What follows from another size where the author measures it not. */
  readonly laws: Readonly<
    Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
  >;

  /** Facets around the handle. */
  readonly flats: number;

  /** What the ball sounds on. */
  readonly acoustic: "plastic" | "wood";
}

/**
 * Strings in a frame, a wooden blade between two rubbers, or a pierced core. A
 * strung racket's handle has eight flats, and the other two are round. Every
 * reference is an estimate.
 */
export const RACKET_BUILDS: Readonly<
  Record<AutoMovieArchetypeRacket.Build, IBuild>
> = {
  strung: {
    throat: "shaft",
    sizes: {
      rimWidth: "The strings end in a frame.",
      stringGauge: "A string has a thickness.",
    },
    reference: { stringGauge: 0.0013 },
    laws: {},
    flats: 8,
    acoustic: "plastic",
  },
  blade: {
    throat: undefined,
    sizes: {
      rubberThickness: "A rubber has a thickness.",
      shoulderAngle: "The blade leaves its oval for the handle.",
    },
    reference: { shoulderAngle: 35 },
    laws: {
      // A blade runs into its handle, so the two make the whole bat.
      length: sum(quantity<Dimension>("headLength"), quantity<Dimension>("handleLength")),
      // An estimate, which stands until the author states the rubber.
      rubberThickness: scaled(1 / 3, quantity<Dimension>("thickness")),
    },
    flats: 24,
    acoustic: "wood",
  },
  core: {
    throat: "shaft",
    sizes: {
      holeDiameter: "The core has holes.",
      holePitch: "The core's holes stand apart.",
    },
    reference: { holeDiameter: 0.011, holePitch: 0.022 },
    laws: {},
    flats: 24,
    acoustic: "plastic",
  },
};
