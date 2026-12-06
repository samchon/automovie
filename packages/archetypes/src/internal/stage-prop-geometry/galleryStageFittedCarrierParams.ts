import { createStageTwoHandedSwordPropArchetype } from "./createStageTwoHandedSwordPropArchetype";

import type { AutoMovieArchetypeStageFittedCarrier } from "../../props/AutoMovieArchetypeStageFittedCarrier";

/** A gallery reference with one independent canonical padded display. */
export function galleryStageFittedCarrierParams(): Readonly<AutoMovieArchetypeStageFittedCarrier.IParams> {
  return {
    display: createStageTwoHandedSwordPropArchetype({
      id: "fitted-carrier-reference-display",
    }),
  };
}
