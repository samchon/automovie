import { AutoMovieArchetypeStageTwoHandedSwordProp } from "../../props/AutoMovieArchetypeStageTwoHandedSwordProp";

import type { AutoMovieArchetypeStageFittedCarrier } from "../../props/AutoMovieArchetypeStageFittedCarrier";

/** A gallery reference with one independent canonical padded display. */
export function REFERENCEStageFittedCarrierArchetype(): Readonly<AutoMovieArchetypeStageFittedCarrier.IParams> {
  return {
    display: AutoMovieArchetypeStageTwoHandedSwordProp.create({
      id: "fitted-carrier-reference-display",
    }),
  };
}
