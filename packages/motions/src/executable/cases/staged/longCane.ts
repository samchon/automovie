import { AutoMovieArchetypeLongCane } from "@automovie/archetypes";

import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { inHand } from "./inHand";
import { partModel } from "./partModel";

/** The long cane `cane` of somebody who does not see. The hand that holds it places it. */
export function longCane(): IPlacedModel {
  return inHand.loose(partModel("cane", AutoMovieArchetypeLongCane.part({ length: 1.32, diameter: 0.012, kg: 0.25, gripLength: 0.2, gripDiameter: 2 * longCane.GRIP })));
}
export namespace longCane {
  /** Metres from the middle line of its grip to the skin. */
  export const GRIP: number = 0.013;
}
