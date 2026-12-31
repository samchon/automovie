import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { STAGE_FOOTWEAR_COLORS } from "../../../internal/wearable-geometry/STAGE_FOOTWEAR_COLORS";
import { STAGE_FOOTWEAR_KINDS } from "../../../internal/wearable-geometry/STAGE_FOOTWEAR_KINDS";
import { STAGE_FOOTWEAR_REFERENCE } from "../../../internal/wearable-geometry/STAGE_FOOTWEAR_REFERENCE";
import { createStageFootwearArchetype } from "../../../internal/wearable-geometry/createStageFootwearArchetype";
import { declareStageFootwearPart } from "../../../internal/wearable-geometry/declareStageFootwearPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares an open shoe for the stage that a foot goes into. */
export namespace AutoMovieArchetypeStageFootwear {
  /**
   * An open-footwear stage prop with a clear upper cavity.
   *
   * The model sits on its sole, with +Z toward the toe. It has an independent
   * rear pull grip, a grip on either side of the heel counter (`leftGrip` on
   * its +X side, `rightGrip` on its -X side), a foot opening whose toe is
   * rounded over `toeDepth` and a heel seat inside the sole.
   *
   * @param params The form, the cavity's clear size and the mass.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageFootwear.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageFootwear.Affordance,
    AutoMovieArchetypeStageFootwear.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createStageFootwearArchetype(physical, seed),
      detail,
      FITTING_DETAILS.stageFootwear,
    );
  }

  /** The fixed profile identifiers. */
  export const KINDS = STAGE_FOOTWEAR_KINDS;

  /** The selected coarse footwear form. */
  export type Kind = "shoe" | "sock";

  /**
   * The affordance ids. The footwear sits on its sole with the toe toward `+Z`:
   *
   * - `grip`: the pull loop behind the heel, `pullRise` above the upper, a handle
   *   `pullSpan` long a hand holds in a power grip round its `pullDiameter`, with `+X` along `X` and
   *   `+Y` pointing back along `-Z`; any turn about it is the same grasp.
   * - `leftGrip`, `rightGrip`: the heel counter's rim on `+X` and `-X`,
   *   `heelSeat` ahead of the heel wall, handles a hand pinches in a precision grip across
   *   the wall to pull the footwear on or off. Each `+Y` points out from the
   *   foot and `+X` points down along the wall, orienting the fingers of the
   *   corresponding hand toward the heel.
   * - `mouth`: the open top, an aperture framed at its toe end at the upper's
   *   rim with `+Y` pointing back toward the heel, the clear `width` across and
   *   the clear `length` long, through which the foot goes in.
   * - `wear`: the heel seat on top of the sole, `heelSeat` ahead of the heel wall, an
   *   unrotated socket where the wearer's heel rests.
   */
  export type Affordance =
    | "grip"
    | "leftGrip"
    | "rightGrip"
    | "mouth"
    | "wear";

  /** The cavity's length, width and height in metres, and the mass in kilograms. */
  export type Measure = "length" | "width" | "height" | "mass";

  /**
   * The measures every piece needs, and sizes in metres that have a value of
   * their own until the author states them:
   *
   * - `wall`, `soleThickness`: the upper's walls and the sole.
   * - `toeDepth`: how far before the toe the side walls begin to round in; a
   *   quarter of `width` when absent.
   * - `heelSeat`: the heel's place ahead of the heel wall.
   * - `pullRise`, `pullBack`: the pull's middle above the upper and behind the
   *   heel.
   * - `pullSpan`, `pullDiameter`, `stayDiameter`: the pull and its two stays.
   */
  export type Dimension =
    | Measure
    | "wall"
    | "soleThickness"
    | "toeDepth"
    | "heelSeat"
    | "pullRise"
    | "pullBack"
    | "pullSpan"
    | "pullDiameter"
    | "stayDiameter";

  /**
   * One complete layout for each form, for display and for callers without
   * measured stage footwear. Its sizes are estimates that an author can state
   * over.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    shoe: {
      ...STAGE_FOOTWEAR_REFERENCE.shoe,
      length: 0.285,
      width: 0.135,
      height: 0.06,
      mass: 0.24,
    },
    sock: {
      ...STAGE_FOOTWEAR_REFERENCE.sock,
      length: 0.285,
      width: 0.135,
      height: 0.06,
      mass: 0.06,
    },
  };

  /**
   * The parts that have a color of their own:
   *
   * - `upper`: the sole, the walls and the pull's stays.
   * - `pull`: the pull behind the heel.
   */
  export type Colored = "upper" | "pull";

  /** The authored colors of a piece of stage footwear whose author states none. */
  export const COLORS: Readonly<
    Record<Kind, Readonly<Record<Colored, string>>>
  > = STAGE_FOOTWEAR_COLORS;

  /** Where the footwear is declared, its form, its measures and an optional identity. */
  export interface IParams
    extends
      Record<Measure, number>,
      Partial<Record<Exclude<Dimension, Measure>, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** The shape rendered by the scene. */
    kind: Kind;

    /** A stable scene identity. */
    id?: string;

    /** What differs from {@link COLORS} of its kind, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Measured cloth of the upper, toe, heel and sole. Without it the pieces stay rigid. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a stage shoe or ankle sock is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;

    /** Measured cloth of the upper, toe, heel and sole. Without it the pieces stay rigid. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** Declare an open stage shoe or ankle sock resting on its sole with pull and wear sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStageFootwearPart(params);
  }
}
