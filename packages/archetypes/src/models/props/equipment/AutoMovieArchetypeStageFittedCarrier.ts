import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { STAGE_FITTED_CARRIER_COLORS } from "../../../internal/stage-prop-geometry/STAGE_FITTED_CARRIER_COLORS";
import { STAGE_FITTED_CARRIER_REFERENCE } from "../../../internal/stage-prop-geometry/STAGE_FITTED_CARRIER_REFERENCE";
import { createStageFittedCarrierArchetype } from "../../../internal/stage-prop-geometry/createStageFittedCarrierArchetype";
import { declareStageFittedCarrierPart } from "../../../internal/stage-prop-geometry/declareStageFittedCarrierPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A carrier fitted to the padded two-handed sword. */
export namespace AutoMovieArchetypeStageFittedCarrier {
  /**
   * A hollow digital carrier for a padded two-handed sword.
   *
   * The carrier stands on its closed base, with its flat channel open along +Y
   * and wide along Z, where the sword's edges face. The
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
    const { detail, ...physical } = params;
    return dressModel(
      createStageFittedCarrierArchetype(physical),
      detail,
      FITTING_DETAILS.stageFittedCarrier,
    );
  }

  /**
   * The affordance ids. The carrier stands on its closed base with its channel
   * open upward along `+Y`:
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
   * The sizes, metres but for `mass`:
   *
   * - `mass`: the empty carrier, kilograms.
   * - `display`: the length of the sword it is made for.
   * - `gripLength`, `guardThickness`, `bladeWidth`, `bladeThickness`: the sword's
   *   sizes of the same names, for one whose author changed them; the padded
   *   two-handed sword's own shares of `display` when absent.
   * - `length`: the carrier's outer length along +Y; as deep as the blade reaches
   *   below its guard when absent.
   * - `opening`, `openingDepth`: the clear channel along Z and along X; the blade
   *   and a `gap` on each side when absent.
   * - `wall`: the walls and the floor.
   * - `gap`: the clearance round the seated sword.
   */
  export type Dimension =
    | "mass"
    | "display"
    | "gripLength"
    | "guardThickness"
    | "bladeWidth"
    | "bladeThickness"
    | "length"
    | "opening"
    | "openingDepth"
    | "wall"
    | "gap";

  /**
   * One complete layout for display and for callers without a measured fitted
   * carrier. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...STAGE_FITTED_CARRIER_REFERENCE,
    display: 1.16,
    mass: 0.25,
  };

  /** The sword the carrier is made for and its scene identity. */
  export interface IParams
    extends Partial<Record<Dimension, number>>, AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** Mass of the complete prop in kilograms. */
    mass: number;
    /**
     * Length of the padded two-handed sword it holds, metres: the `length` given
     * to `AutoMovieArchetypeStageBladeProp` for its `longsword`.
     */
    display: number;

    /** The carrier model's own id, distinct from the display's id. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a colour of its own. */
  export type Colored = "base" | "sides" | "ends";

  /** The authored colours of a fitted display carrier whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_FITTED_CARRIER_COLORS;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a fitted stage sword carrier is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /** Declare a fitted stage carrier standing on its base with `mouth`, `seated`, `opening` and `belt`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStageFittedCarrierPart(params);
  }
}
