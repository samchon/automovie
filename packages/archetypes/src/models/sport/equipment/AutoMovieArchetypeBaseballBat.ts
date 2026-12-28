import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SPORT_DRAWINGS } from "../../../internal/sport-implements/SPORT_DRAWINGS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { declareBaseballBatPart } from "../../../internal/sport-parts/declareBaseballBatPart";
import { BASEBALL_BAT_COLORS } from "../../../internal/stage-prop-geometry/BASEBALL_BAT_COLORS";
import{ CLUB_BUILD_MODELS } from "../../../internal/stage-prop-geometry/CLUB_BUILD_MODELS";
import { CLUB_BUILD_UNITS } from "../../../internal/stage-prop-geometry/CLUB_BUILD_UNITS";
import { CLUB_REFERENCE } from "../../../internal/stage-prop-geometry/CLUB_REFERENCE";
import type { ClubDimension } from "../../../internal/stage-prop-geometry/ClubDimension";
import { createBaseballBatArchetype } from "../../../internal/stage-prop-geometry/createBaseballBatArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a wooden baseball bat. */
export namespace AutoMovieArchetypeBaseballBat {
  /**
   * A wooden baseball bat with its own grip and barrel contact.
   *
   * The model stands along +Y on its knob. The strike contact faces +Z on the
   * barrel.
   *
   * Use `detail: "high"` for a rounded knob, a wound grip and a barrel cupped at its end.
   *
   * @param params The identifier, a measured bat or the author's own, its
   *   diameters and any other size.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeBaseballBat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBaseballBat.Affordance,
    ClubDimension
  > {
    const { detail, ...bat } = params;
    return dressModel(
      createBaseballBatArchetype(bat, seed),
      detail,
      SPORT_DRESSES.baseballBat,
      () => SPORT_DRAWINGS.baseballBat,
    );
  }

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `barrelLength`: the thick end, up to the tip.
   * - `knobDiameter`, `knobLength`: the knob under the lower hand.
   * - `sweet`: from the tip down to where the bat meets the ball.
   * - `tipLength`: the end of the barrel over which it narrows to `tipDiameter`.
   */
  export type Shape =
    | "barrelLength"
    | "knobDiameter"
    | "knobLength"
    | "sweet"
    | "tipLength";

  /**
   * The sizes that follow the others unless the author states them, metres:
   *
   * - `handleLength`: from the knob's end to where the bat begins to widen; three
   *   tenths of the bat.
   * - `tipDiameter`: the barrel's at its tip; the full barrel's. A torpedo bat's
   *   is less.
   * - `hands`: the run of the handle above the knob that both hands take; the
   *   whole of it.
   */
  export type Followed = "handleLength" | "tipDiameter" | "hands";

  /**
   * The dimensions: a {@link Shape}, a {@link Followed}, and `diameter`, the
   * barrel's, `handleDiameter` and `length`, metres, and `mass`, kilograms.
   */
  export type Dimension =
    | Shape
    | Followed
    | "diameter"
    | "handleDiameter"
    | "length"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CLUB_BUILD_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE = {
    ...CLUB_REFERENCE.bat,
    diameter: 0.065,
    handleDiameter: 0.024,
  } as const;

  /**
   * The affordance ids:
   *
   * - `grip`: the run of the slender handle that both hands take, one above the
   *   other, in a two-hand power grip. The run starts at the top of the knob
   *   and is `hands` long. Its frame sits on the bat's axis at the run's middle,
   *   with `+X` along the bat toward the barrel and `+Y` toward `-Z`, the side
   *   the hands close from. The handle is round, so any turn about it is the
   *   same grasp.
   * - `primaryGrip`, `supportGrip`: separate single-hand halves of that run,
   *   nearest the barrel and knob respectively.
   * - `face`: the barrel's sweet spot, `sweet` below the bat's tip on the
   *   barrel's `+Z` surface, where a swing meets the ball. Its `+Y` points
   *   out of the barrel along `+Z` and its `+X` along the model's `+X`.
   */
  export type Affordance = "grip" | "primaryGrip" | "supportGrip" | "face";

  /**
   * The four measured maple bats, each fixing its length and mass:
   *
   * - `s154`: 35.2 in, 33.9 oz.
   * - `s155`: 35.1 in, 34 oz.
   * - `t153`: 35.2 in, 34 oz.
   * - `t156`: 35.1 in, 34.5 oz.
   */
  export type Model = keyof typeof CLUB_BUILD_MODELS.bat;

  /**
   * The measured maple bats whole, their length and weight from Nathan, Smith
   * and Russell, Studies of the Torpedo Bat, ISEA 2026, Table 1
   * (https://baseball.physics.illinois.edu/ISEA2026-Torpedo-v7.pdf).
   */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = CLUB_BUILD_MODELS.bat;

  /** The bat's sizes and identity. */
  export interface IParams
    extends
      Partial<Record<Shape | Followed, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    diameter: number;
    handleDiameter: number;

    /** Of a `specimen`, metres; a recorded bat has its own. */
    length?: number;

    /** Of a `specimen`, kilograms; a recorded bat has its own. */
    mass?: number;

    /**
     * A recorded bat, or `specimen`, whose `length` and `mass` the author
     * states. Drawn from the seed when absent and reported without one.
     */
    model?: Model | "specimen";

    /** The model's id, unique in a scene; `club` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a colour of its own. */
  export type Colored = "wood";

  /** The authored colours of a baseball bat whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BASEBALL_BAT_COLORS;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Model>(CLUB_BUILD_MODELS.bat),
  } as const;

  /** A bat that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The measured bat whose length and weight stand where none is stated; `s154` when absent. */
    readonly model?: Model;

    /** The bat, kilograms; that of its `model` when absent. */
    readonly massKg?: PartMeasure;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a wooden bat as one part that stands along `+Y` on its knob, at `base`.
   *
   * Its sites are those of {@link Affordance}.
   *
   * @param params The sizes; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBaseballBatPart(params);
  }
}
