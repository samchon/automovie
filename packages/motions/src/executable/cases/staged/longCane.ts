import { AutoMovieArchetypeLongCane } from "@automovie/archetypes";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { inHand } from "./inHand";

/** The long cane `cane` of somebody who does not see. The hand that holds it places it. */
export function longCane(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeLongCane.create({ location: here(), id: "cane", length: 1.32, diameter: 0.012, mass: 0.25, gripLength: 0.2, gripDiameter: 2 * longCane.GRIP }, 1));
}
export namespace longCane {
  /** Metres from the middle line of its grip to the skin. */
  export const GRIP: number = 0.013;
}
