import type { AutoMovieArchetypeStageFittedCarrier } from "../../props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { createStageTwoHandedSwordPropArchetype } from "./createStageTwoHandedSwordPropArchetype";

/** A gallery reference with one independent canonical padded display. */
export function galleryStageFittedCarrierParams(): Readonly<AutoMovieArchetypeStageFittedCarrier.IParams> {
  return {
    display: requireStockArchetype(
      createStageTwoHandedSwordPropArchetype({
        id: "fitted-carrier-reference-display",
      }),
    ),
  };
}
