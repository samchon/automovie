import type { AutoMovieArchetypeStageFittedCarrier } from "../../props/AutoMovieArchetypeStageFittedCarrier";
import { createStageTwoHandedSwordPropArchetype } from "./createStageTwoHandedSwordPropArchetype";

/** A gallery reference with one independent canonical padded display. */
export function galleryStageFittedCarrierParams(): Readonly<AutoMovieArchetypeStageFittedCarrier.IParams> {
  return {
    display: createStageTwoHandedSwordPropArchetype({
      id: "fitted-carrier-reference-display",
    }),
  };
}
