import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareRoundaboutPartParams } from "../../../internal/architecture-parts/IDeclareRoundaboutPartParams";
import { declareRoundaboutPart } from "../../../internal/architecture-parts/declareRoundaboutPart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { ROUNDABOUT_UNITS } from "../../../internal/mounted-fixtures/ROUNDABOUT_UNITS";
import { declareRoundabout } from "../../../internal/mounted-fixtures/declareRoundabout";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail as Detail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a playground roundabout that its riders push round. */
export namespace AutoMovieArchetypeRoundabout {
  /**
   * A playground roundabout: a round platform with upright grab bars on a spindle,
   * whose axis is `+y` through the origin. It stands on the place's own ground,
   * which riders push off from.
   *
   * The joint `disc` turns the platform with its bars without end.
   *
   * @param params Every dimension of the spindle and the disc.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeRoundabout.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRoundabout.Affordance,
    AutoMovieArchetypeRoundabout.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      declareRoundabout(physical),
      detail,
      FITTING_DETAILS.roundabout,
    );
  }

  /**
   * The affordance ids:
   *
   * - `disc`: the turn of the disc about `+Y`, a positive one from `+Z` toward `+X`.
   * - `platform`: the disc's top at its centre, `height` above the ground, an
   *   unrotated surface frame the disc's diameter across, where riders stand or
   *   sit.
   * - `bar0`, `bar1` and so on: the grab bars, spaced evenly from `+Z` toward
   *   `+X`, inboard of the rim. Four of them stand a quarter turn apart. Each
   *   grip follows its post and ends at its top.
   *
   * The platform and the bars ride `disc`.
   */
  export type Affordance = "disc" | "platform" | `bar${number}`;

  /**
   * The disc's `radius`, the `height` of its top, its thickness `deck`, the
   * spindle's radius `spindleRadius`, how far a bar's axis stands `inboard` of the
   * rim, `barHeight` over the platform, `barDiameter` and the `gripLength` a hand
   * may take below a bar's top, metres, the whole `mass` and in it the `discMass` of
   * the disc with its bars, kilograms. The compiler reads `barReach`, a bar's
   * distance from the spindle.
   */
  export type Dimension =
    | "radius"
    | "height"
    | "deck"
    | "spindleRadius"
    | "inboard"
    | "barHeight"
    | "barDiameter"
    | "gripLength"
    | "barReach"
    | "mass"
    | "discMass";

  /** Every size of the roundabout, metres, and its masses, kilograms. */
  export interface IParams
    extends
      Readonly<Record<Exclude<Dimension, "barReach">, number>>,
      Detail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /**
     * How many grab bars stand on the disc; four when omitted.
     *
     * @minimum 1
     */
    bars?: number;

    /** The scene's model identifier, `roundabout` when omitted. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"spindle" | "platform" | "bar", string>>>;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = ROUNDABOUT_UNITS;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    height: 0.2,
    radius: 1.5,
    mass: 290,
    discMass: 235,
    spindleRadius: 0.06,
    deck: 0.03,
    inboard: 0.1,
    barHeight: 0.8,
    barDiameter: 0.03,
    gripLength: 0.2,
  } as const;

  /** Parameters for declaring a playground roundabout as a reusable part. */
  export type IPartParams = IDeclareRoundaboutPartParams;

  /**
   * Declare a playground roundabout as a composable part with endless `disc` hinge,
   * round `platform` site, upright grab bars `bar0`, `bar1` and so on, and the places
   * `foot0`, `foot1` and so on where they stand. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for rimmed platform, sleeved spindle and grips.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareRoundaboutPart(params);
  }
}
