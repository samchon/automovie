import { AutoMovieArchetypeStageTwoHandedSwordProp } from "../../props/AutoMovieArchetypeStageTwoHandedSwordProp";

import type { AutoMovieArchetypeStageFittedCarrier } from "../../props/AutoMovieArchetypeStageFittedCarrier";

export function REFERENCEStageFittedCarrierArchetype(): Readonly<AutoMovieArchetypeStageFittedCarrier.IParams> {
  return {
    display: AutoMovieArchetypeStageTwoHandedSwordProp.create({
      id: "fitted-carrier-reference-display",
    }),
  };
}
