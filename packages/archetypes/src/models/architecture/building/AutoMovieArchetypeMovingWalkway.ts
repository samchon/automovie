import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareMovingWalkwayPartParams } from "../../../internal/architecture-parts/IDeclareMovingWalkwayPartParams";
import { declareMovingWalkwayPart } from "../../../internal/architecture-parts/declareMovingWalkwayPart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { MOVING_WALKWAY_BANDS } from "../../../internal/passenger-conveyance/MOVING_WALKWAY_BANDS";
import { MOVING_WALKWAY_BUILD } from "../../../internal/passenger-conveyance/MOVING_WALKWAY_BUILD";
import { MOVING_WALKWAY_COLORS } from "../../../internal/passenger-conveyance/MOVING_WALKWAY_COLORS";
import { MOVING_WALKWAY_SIDES } from "../../../internal/passenger-conveyance/MOVING_WALKWAY_SIDES";
import { MOVING_WALKWAY_UNITS } from "../../../internal/passenger-conveyance/MOVING_WALKWAY_UNITS";
import { createMovingWalkwayArchetype } from "../../../internal/passenger-conveyance/createMovingWalkwayArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeEscalator } from "./AutoMovieArchetypeEscalator";

/** Declares a level moving walkway between two landings. */
export namespace AutoMovieArchetypeMovingWalkway {
  /**
   * A horizontal moving walkway (autowalk): a level pallet band between two
   * combs, flush with the landings at `y = 0`.
   *
   * The entry comb lies across `x` at `z = 0` and the band runs toward `+Z` to
   * the exit comb at `z = length`. The channel `run` states how many metres the
   * band has gone: its pallets go to the exit comb, turn down and come back below
   * without end, and a negative value runs them the other way. The two handrails
   * are drawn still, since a smooth rail looks the same while it runs.
   *
   * @param params Fixed dimensions.
   * @param seed The seed for any unfixed dimension.
   * @returns The model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeMovingWalkway.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMovingWalkway.Affordance,
    AutoMovieArchetypeMovingWalkway.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createMovingWalkwayArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.conveyance,
    );
  }

  /**
   * The affordance ids. The band runs from the entry comb at `Z = 0` to the
   * exit comb at `Z = length`, all flush at `y = 0`, and every surface is an
   * unrotated frame with `+Y` up, the band's `width` across:
   *
   * - `entryLanding`: the fixed plate before the entry comb, the landing depth along `-Z`,
   *   where a rider waits and steps on.
   * - `exitLanding`: the fixed plate past the exit comb, the landing depth along `+Z`,
   *   where a rider steps off.
   * - `band`: the place between the combs at its middle, the band's `length`
   *   deep. It stays where it is while the pallets run through it.
   * - `pallet0`, `pallet1` and so on: the tops of the pallets, numbered from the
   *   entry comb along the way they run, each one `pitch` deep. A rider stands on
   *   one and is carried. At rest `pallet0` comes up at the comb, the next ones
   *   lie level and the last ones hang below.
   * - `leftGrip0`, `rightGrip0` and so on: the stretch of each handrail beside the
   *   pallet of that number, one `pitch` long, which runs with it. It is taken as
   *   the handrails are.
   * - `leftHandrail`, `rightHandrail`: the handrails on `+X` and `-X`, the
   *   `railOffset` outside the band's edges at the `handrail` height. Each
   *   is a handle the band's `length` long that a hand grips in a power grip
   *   round its specified diameter, framed at the middle with `+Y` up and `+X` along `+Z`;
   *   its panel stands below it, so the hand closes from above.
   */
  export type Affordance =
    | "entryLanding"
    | "exitLanding"
    | "band"
    | `pallet${number}`
    | "leftHandrail"
    | "rightHandrail"
    | `leftGrip${number}`
    | `rightGrip${number}`;

  /**
   * Length and pallet width and handrail height in metres, and mass in
   * kilograms.
   */
  export type Dimension = "length" | "width" | "handrail" | "mass";

  /** The pallets of the band and the way they turn back, metres. */
  export interface IPallets {
    /**
     * From one pallet to the next, each as deep as this.
     *
     * @exclusiveMinimum 0
     */
    pitch: number;

    /**
     * Radius on which the band turns down behind each comb.
     *
     * @exclusiveMinimum 0
     */
    turn: number;
  }

  /** What stands beside the pallets: the skirts and the panels that carry the handrails. */
  export type ISides = Pick<AutoMovieArchetypeEscalator.IBuild, "skirt" | "balustrade">;

  /** The estimated sides of a walkway whose author states none. */
  export const SIDES: Readonly<ISides> = MOVING_WALKWAY_SIDES;

  /** The estimated pallets of a walkway whose author states none. */
  export const PALLETS: Readonly<IPallets> = MOVING_WALKWAY_BUILD;

  /**
   * What has a colour of its own:
   *
   * - `landings`: the two floor plates.
   * - `pallets`: the pallets.
   * - `skirts`: the skirts beside the pallets, the decks and the outer cladding.
   * - `panels`: the panels under the handrails.
   * - `rails`: the handrails.
   */
  export type Colored = "landings" | "pallets" | "skirts" | "panels" | "rails";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> =
    MOVING_WALKWAY_COLORS;

  /** The dimensions the author states; a seed draws the rest from their bands. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** Source of the builder call. */
    location?: IAutoMovieCompilerLocation;

    /** Installed mass in kilograms. */
    mass: number;

    /** Plate thickness, landing depth and rail geometry in metres. */
    plate: number;
    landing: number;
    railOffset: number;
    railDiameter: number;

    /** What differs from {@link PALLETS}. */
    pallets?: Partial<IPallets>;

    /** What differs from {@link SIDES}. */
    sides?: Partial<ISides>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The scene's model identifier, `movingWalkway` when omitted. */
    id?: string;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MOVING_WALKWAY_UNITS;

  /** The dimensions' bands. */
  export const BANDS: Readonly<Record<Exclude<Dimension, "mass">, IAutoMovieModelBand>> =
    MOVING_WALKWAY_BANDS;

  /** Reference installation measurements in metres and kilograms. */
  export const REFERENCE = {
    mass: 7500,
    plate: 0.05,
    landing: 1,
    railOffset: 0.1,
    railDiameter: 0.08,
  } as const;

  /** Parameters for declaring a horizontal moving walkway as a reusable part. */
  export type IPartParams = IDeclareMovingWalkwayPartParams;

  /**
   * Declare a horizontal moving walkway as a composable part with entry/exit
   * landings, pallet band, handrails and independent `run` channel. Pass
   * `detail: "high"` on `AutoMovieArchetypePart.use(...)` for dressed landings and rails.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareMovingWalkwayPart(params);
  }
}
