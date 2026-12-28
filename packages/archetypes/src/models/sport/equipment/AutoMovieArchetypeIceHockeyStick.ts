import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import{ ICE_HOCKEY_STICK_BANDS } from "../../../internal/sport-implements/ICE_HOCKEY_STICK_BANDS";
import { ICE_HOCKEY_STICK_REFERENCE } from "../../../internal/sport-implements/ICE_HOCKEY_STICK_REFERENCE";
import { ICE_HOCKEY_STICK_UNITS } from "../../../internal/sport-implements/ICE_HOCKEY_STICK_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createIceHockeyStickArchetype } from "../../../internal/sport-implements/createIceHockeyStickArchetype";
import { declareIceHockeyStickPart } from "../../../internal/sport-parts/declareIceHockeyStickPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares an ice hockey stick. */
export namespace AutoMovieArchetypeIceHockeyStick {
  /**
   * An ice hockey stick with a blade face and a two-hand shaft grip.
   *
   * The blade lies flat on the ice from the heel at the model origin along +X, or
   * along -X for a player who shoots right. Its striking face points +Z, toward
   * which it curves to the toe. The shaft leans away from the toe by the stick's
   * lie, so that the player stands on the heel's side.
   *
   * Use `detail: "high"` for a shaft with round edges and tape wound to a knob at its end.
   *
   * @param params The measured weight and blade, and any size the author states.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeIceHockeyStick.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeIceHockeyStick.Affordance,
    AutoMovieArchetypeIceHockeyStick.Dimension
  > {
    const { detail, ...stick } = params;
    return dressModel(
      createIceHockeyStickArchetype(stick, seed),
      detail,
      SPORT_DRESSES.iceHockeyStick,
    );
  }
  /**
   * The sizes, metres unless stated:
   *
   * - `length`: from the ice to the shaft's top along the stick.
   * - `head`, `reach`, `bladeThickness`: the blade's height, its length from the
   *   heel to the toe, and its thickness.
   * - `width`, `depth`: the shaft's section.
   * - `curve`: how far the toe ends ahead of the line the blade leaves the heel
   *   along.
   * - `lie`: the angle between the blade and the shaft, degrees. A stick marked 5
   *   has 135, and each number more has 2 less.
   * - `neck`: how far the heel is moulded up the shaft.
   * - `lean`: how far the shaft leans, degrees, which follows from its lie.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "head"
    | "reach"
    | "width"
    | "depth"
    | "mass"
    | "bladeThickness"
    | "curve"
    | "lie"
    | "neck"
    | "lean";

  /**
   * The affordance ids:
   *
   * - `blade`: the middle of the blade's striking face, where the stick meets the
   *   puck. Its `+Y` points along `+Z` and its `+X` along the blade away from the
   *   heel. The contact is the blade's length (`reach`) across and its height
   *   (`head`) deep.
   * - `grip`: the whole rectangular shaft above the heel, held by both hands.
   *   Its frame sits on the shaft's axis at the shaft's middle, with `+X` up
   *   the shaft and `+Y` toward `+Z`, the face's side. The hands pinch the
   *   shaft's depth (`depth`), and its two flat faces make the grasp repeat
   *   after half a turn.
   */
  export type Affordance = "blade" | "grip";

  /**
   * The parts that have a color of their own:
   *
   * - `blade`: the blade and its heel.
   * - `shaft`: the shaft.
   */
  export type Colored = "blade" | "shaft";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.iceHockeyStick;

  /**
   * The identifier, the measured weight and blade, the side the player shoots
   * from, and any size stated in place of its reference.
   */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "lean">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `iceHockeyStick` when absent. */
    id?: string;
    mass: number;
    bladeThickness: number;

    /**
     * The side of the player the blade lies on; `left` when absent. The toe
     * points away from the player to that side.
     */
    hand?: "left" | "right";
  }

  /** The unit of each size. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ICE_HOCKEY_STICK_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...ICE_HOCKEY_STICK_REFERENCE,
    mass: 0.4,
    bladeThickness: 0.015,
  };

  /** The size that a rule gives as a range. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    ICE_HOCKEY_STICK_BANDS;

  /** A stick that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass" | "lean">, PartMeasure>>> {
    /** The side of the player that the blade lies on; `left` when absent. */
    readonly hand?: "left" | "right";

    /** The stick, kilograms; 0.4 when absent. */
    readonly massKg?: PartMeasure;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare an ice hockey stick as one part whose blade lies flat on the ice from its heel at
   * `base`, along `+X` or, for a player who shoots right, along `-X`.
   *
   * Its sites are those of {@link Affordance}.
   *
   * @param params The sizes; those of {@link REFERENCE} and the middle of {@link BANDS} when
   *   absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareIceHockeyStickPart(params);
  }
}
