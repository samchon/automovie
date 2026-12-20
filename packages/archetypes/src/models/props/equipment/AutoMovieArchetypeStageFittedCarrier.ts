import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createStageFittedCarrierArchetype } from "../../../internal/stage-prop-geometry/createStageFittedCarrierArchetype";

/** A carrier fitted to the padded two-handed sword. */
export namespace AutoMovieArchetypeStageFittedCarrier {
  /**
   * A hollow digital carrier for a padded two-handed sword.
   *
   * The carrier stands on its closed base, with its channel open along +Y. The
   * display faces down at both root frames. At "seated" its cap is above the
   * base and its guard sits above the physical mouth. At "opening" the whole
   * display clears the mouth. The "belt" hook faces the wearer along −X.
   *
   * @param params Scene identity, size in metres and complete mass in kilograms.
   * @returns The padded prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageFittedCarrier.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageFittedCarrier.Affordance,
    AutoMovieArchetypeStageFittedCarrier.Dimension
  > {
    return createStageFittedCarrierArchetype(params);
  }

  /**
   * The affordance ids. The carrier stands on its closed base with its square
   * channel open upward along `+Y`:
   *
   * - `mouth`: the channel's open top at the carrier's `length`, an unrotated
   *   socket the display's tip enters.
   * - `seated`: where the display's root frame sits when the display rests in the
   *   carrier, its guard just above the mouth, a socket whose `+Y` points down
   *   so the display hangs point first.
   * - `opening`: where the display's root frame sits once the whole display has
   *   cleared the mouth, above `seated` on the same axis, framed the same way.
   * - `belt`: a hook on the carrier's `-X` side near the mouth, its `+Y` pointing
   *   out along `-X` toward the wearer, which hangs the carrier from a belt.
   */
  export type Affordance = "belt" | "mouth" | "opening" | "seated";

  /**
   * The length of the sword it is made for, the carrier's outer length along +Y
   * and its square clear channel width, metres.
   */
  export type Dimension = "mass" | "display" | "length" | "opening";

  /** The sword the carrier is made for and its scene identity. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    /** Mass of the complete prop in kilograms. */
    mass: number;
    /**
     * Length of the padded two-handed sword it holds, metres: the `length` given
     * to `AutoMovieArchetypeStageTwoHandedSwordProp`.
     */
    display: number;

    /** The carrier model's own id, distinct from the display's id. */
    id?: string;
  }
}
