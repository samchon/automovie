import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { inHand } from "./inHand";

/** An empty bottle of half a litre that stands at a place. */
export function waterBottle(id: string, at: IAutoMovieVector3): IPlacedModel {
  return inHand.lying(AutoMovieArchetypeDrinkware.create({ location: here(), id, kind: "waterBottle", wall: 0.001, height: 0.22, diameter: 2 * waterBottle.RADIUS, neckDiameter: 0.028, neckHeight: 0.03, mass: 0.023 }, 1), { at });
}
export namespace waterBottle {
  /** Metres from its middle line to its side. */
  export const RADIUS: number = 0.0325;
}
