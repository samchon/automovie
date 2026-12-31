import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { LACE_UP_SHOE_COLORS } from "../../../internal/wearable-geometry/LACE_UP_SHOE_COLORS";
import { LACE_UP_SHOE_REFERENCE } from "../../../internal/wearable-geometry/LACE_UP_SHOE_REFERENCE";
import { LACE_UP_SHOE_UNITS } from "../../../internal/wearable-geometry/LACE_UP_SHOE_UNITS";
import { createLaceUpShoeArchetype } from "../../../internal/wearable-geometry/createLaceUpShoeArchetype";
import { declareLaceUpShoePart } from "../../../internal/wearable-geometry/declareLaceUpShoePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A shoe with open eyelets for a separately authored lace. */
export namespace AutoMovieArchetypeLaceUpShoe {
  /**
   * Build a shoe resting on its sole at Y=0 with its toe toward +Z. The upper is
   * hollow from the heel to the toe and open behind the tongue. The `leftLaceMouth`
   * and `rightLaceMouth` circular apertures sit at the upper mouths of the rear
   * eyelets. Left is +X.
   *
   * @param params The sole's authored footprint, the shoe's mass, and any of its
   *   other sizes.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...physical } = params;
    return dressModel(
      createLaceUpShoeArchetype(physical, seed),
      detail,
      FITTING_DETAILS.laceUpShoe,
    );
  }

  /**
   * `leftLaceMouth` and `rightLaceMouth` are the two rear eyelet apertures beside the
   * tongue. `wear` is the heel's seat on the sole, `heelSeat` ahead of the heel's
   * wall. `mouth` is where the foot goes in, level with the collar. `toes` turns
   * the toe up about the ball, from flat to `toeBend`.
   */
  export type Affordance =
    | "leftLaceMouth"
    | "rightLaceMouth"
    | "wear"
    | "mouth"
    | "toes";

  /** The sole's footprint in metres and the shoe's mass in kilograms. */
  export type FootprintDimension = "length" | "width" | "mass";

  /**
   * The places along and across the sole, metres, each an estimated share of
   * the footprint where the author states none. Lengths along Z start at the
   * sole's middle.
   *
   * - `heelWidth`, `heelDepth`: the heel's width and how deep it rounds.
   * - `ball`: forward to the widest line, where the toe begins to round.
   * - `vamp`: forward to where the upper closes over the foot.
   * - `railWidth`, `railReach`: a lace rail's width and how far its middle lies
   *   from the shoe's.
   * - `railEnds`: how much longer a rail is than its row of eyelets.
   * - `tipWidth`: the upper where it closes at the toe's end.
   * - `tongueWidth`, `tongueLength`: the tongue's.
   * - `eyeletReach`: from the shoe's middle across to an eyelet's.
   * - `eyeletBack`, `eyeletPitch`: back to the rear eyelet, and from one eyelet to
   *   the next.
   * - `tabWidth`: the tab between a rail and an eyelet; three of the eyelet's wires
   *   unless stated.
   */
  export type PlaceDimension =
    | "heelWidth"
    | "heelDepth"
    | "ball"
    | "vamp"
    | "railWidth"
    | "railReach"
    | "railEnds"
    | "tipWidth"
    | "tabWidth"
    | "tongueWidth"
    | "tongueLength"
    | "eyeletReach"
    | "eyeletBack"
    | "eyeletPitch";

  /** Every dimension of a shoe. */
  export type AuthoredDimension = FootprintDimension | PlaceDimension | keyof IReference;

  /** The stated dimensions and half chords of the toe at the three stations ahead of the ball. */
  export type Dimension =
    | AuthoredDimension
    | "halfBall"
    | "midOffset" | "midChord"
    | "endOffset" | "endChord"
    | "tipOffset" | "tipChord";

  /**
   * The sizes in metres that an estimate fills where none is stated:
   *
   * - `soleThickness`, `wall`, `tongueThickness`: the sole's, the upper's and the
   *   tongue's thickness.
   * - `collarHeight`, `instepHeight`, `toeHeight`: from the ground to the top of the
   *   sides, of the upper at the ball and of the upper at the toe.
   * - `railHeight`: a lace rail's, above the collar.
   * - `eyeletBore`, `eyeletWire`: radii of an eyelet's opening and of its wire.
   * - `heelSeat`: from the heel's wall to the heel's seat.
   */
  export type IReference = Readonly<
    Record<
      | "soleThickness"
      | "wall"
      | "collarHeight"
      | "instepHeight"
      | "toeHeight"
      | "railHeight"
      | "tongueThickness"
      | "eyeletBore"
      | "eyeletWire"
      | "heelSeat",
      number
    >
  >;

  /**
   * One complete layout for display and for callers without a measured lace-up
   * shoe. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: Readonly<
    Record<FootprintDimension | keyof IReference, number>
  > = {
    ...LACE_UP_SHOE_REFERENCE,
    length: 0.27,
    width: 0.115,
    mass: 0.24,
  };

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LACE_UP_SHOE_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `sole`: the sole.
   * - `upper`: the upper, the lace rails and the tabs that hold the eyelets.
   * - `tongue`: the tongue.
   * - `eyelets`: the eyelets.
   */
  export type Colored = "sole" | "upper" | "tongue" | "eyelets";

  /** The authored colors of a lace-up shoe whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LACE_UP_SHOE_COLORS;

  /** Where the shoe is declared, its measures and an optional scene identity. */
  export interface IParams
    extends
      Record<FootprintDimension, number>,
      Partial<Record<PlaceDimension | keyof IReference, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Unique scene prop id. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** How far the toe turns up at the ball, degrees; 60, an estimate, when absent. */
    readonly toeBend?: number;

    /**
     * Pairs of open eyelets, `3` when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly rows?: number;
  }

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a lace-up shoe is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<AuthoredDimension, "mass">, PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly toeBend?: number;
    readonly rows?: number;
    readonly kg?: number;
  }

  /** Declare a lace-up shoe standing on its sole with `toes` hinge and eyelet sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLaceUpShoePart(params, REFERENCE);
  }
}
