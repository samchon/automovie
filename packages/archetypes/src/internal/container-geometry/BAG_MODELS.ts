import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

/**
 * Each kind's models whole, the default first: a suitcase's height x width x
 * depth, Lufthansa's carry-on limit 55 x 40 x 23 cm
 * (https://www.lufthansa.com/us/en/carry-on-baggage) and IATA's 56 x 45 x 25
 * cm guide
 * (https://www.iata.org/en/programs/ops-infra/baggage/passenger-baggage-rules/).
 */
export const BAG_MODELS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBag.Kind,
      Readonly<
        Record<AutoMovieArchetypeBag.Model, AutoMovieArchetypeBag.Figures>
      >
    >
  >
> = {
  suitcase: {
    lufthansa: { height: 0.55, width: 0.4, depth: 0.23 },
    iata: { height: 0.56, width: 0.45, depth: 0.25 },
  },
};
