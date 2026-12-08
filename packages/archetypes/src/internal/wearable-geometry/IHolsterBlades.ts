import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";

export interface IHolsterBlades {
  scabbard: Readonly<
    Record<
      AutoMovieArchetypeHolster.ScabbardBlade,
      AutoMovieArchetypeHolster.Fitted
    >
  >;
  sheath: Readonly<
    Record<
      AutoMovieArchetypeHolster.SheathBlade,
      AutoMovieArchetypeHolster.Fitted
    >
  >;
}
