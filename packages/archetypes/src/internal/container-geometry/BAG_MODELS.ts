import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

/**
 * A suitcase's height, width and depth by the carry-on limit it just meets,
 * metres.
 *
 * @reference Lufthansa, Carry-on baggage,
 *   https://www.lufthansa.com/us/en/carry-on-baggage: the 55 x 40 x 23 cm limit.
 * @reference IATA, Passenger baggage rules,
 *   https://www.iata.org/en/programs/ops-infra/baggage/passenger-baggage-rules/:
 *   the 56 x 45 x 25 cm that it says many airlines apply.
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
