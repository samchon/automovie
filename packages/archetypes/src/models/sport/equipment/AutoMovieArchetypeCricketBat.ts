import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import{ CRICKET_BAT_REFERENCE } from "../../../internal/sport-implements/CRICKET_BAT_REFERENCE";
import { CRICKET_BAT_UNITS } from "../../../internal/sport-implements/CRICKET_BAT_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createCricketBatArchetype } from "../../../internal/sport-implements/createCricketBatArchetype";
import { declareCricketBatPart } from "../../../internal/sport-parts/declareCricketBatPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a cricket bat. */
export namespace AutoMovieArchetypeCricketBat {
  /**
   * A cricket bat with a rounded face, a spine that swells down the back and a
   * two-hand handle.
   *
   * The bat stands on its toe with the handle along +Y over the origin and the
   * blade's face toward +Z. The face bows back between its toe and its shoulders.
   * Without a stated size it is the longest and broadest bat the Laws allow.
   *
   * Use `detail: "high"` for the ringed rubber grip on the handle.
   *
   * @param params The measured weight and handle, and any size the author states.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeCricketBat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCricketBat.Affordance,
    AutoMovieArchetypeCricketBat.Dimension
  > {
    const { detail, ...bat } = params;
    return dressModel(
      createCricketBatArchetype(bat, seed),
      detail,
      SPORT_DRESSES.cricketBat,
    );
  }
  /**
   * The sizes, metres unless stated:
   *
   * - `length`, `head`: from the toe to the handle's top, and the blade's length.
   * - `width`, `depth`: the blade's width and its greatest thickness.
   * - `edge`, `ridge`: how thick it stands at its sides, and the breadth of its
   *   spine.
   * - `handleDiameter`: the round handle.
   * - `swell`: how far over its toe it is thickest.
   * - `toeDepth`, `shoulderDepth`: its thickness at its toe and where its shoulders
   *   begin.
   * - `shoulder`: how far its shoulders draw in to the handle.
   * - `camber`, `crown`: how far its face falls back at its sides, and the breadth
   *   of its flat middle.
   * - `bow`: how far its face lies behind its toe where it is thickest.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "head"
    | "width"
    | "depth"
    | "edge"
    | "ridge"
    | "handleDiameter"
    | "swell"
    | "toeDepth"
    | "shoulder"
    | "shoulderDepth"
    | "camber"
    | "crown"
    | "bow"
    | "mass";

  /**
   * The affordance ids:
   *
   * - `blade`: the face half way up the blade, where a stroke meets the ball. Its
   *   `+Y` points out of the face along `+Z` and its `+X` across the blade along
   *   the model's `+X`. The contact is the blade's width across and the blade's
   *   length (`head`) from toe to handle.
   * - `grip`: the whole round handle from the blade's shoulder to the handle's
   *   top, held by both hands. Its frame sits on the handle's axis at the run's
   *   middle, with `+X` up the handle and `+Y` toward `+Z`, the face's side.
   *   The handle is round, so any turn about it is the same grasp.
   */
  export type Affordance = "blade" | "grip";

  /**
   * The parts that have a color of their own:
   *
   * - `blade`, `handle`: each its own.
   */
  export type Colored = "blade" | "handle";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.cricketBat;

  /**
   * The identifier, the measured weight and handle, and any size stated in place
   * of its reference. The blade is 48% of the bat's length, its spine 15% and the
   * face's flat middle half of its width, where the author states none of them.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `cricketBat` when absent. */
    id?: string;
    mass: number;
    handleDiameter: number;
  }

  /** The unit of each size. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CRICKET_BAT_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...CRICKET_BAT_REFERENCE,
    mass: 1.1,
    handleDiameter: 0.035,
  };

  /** A bat that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The bat, kilograms; 1.1 when absent. */
    readonly massKg?: PartMeasure;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a cricket bat as one part that stands on its toe over `base`, its face toward `+Z`.
   *
   * Its sites are those of {@link Affordance}.
   *
   * @param params The sizes; those of {@link REFERENCE} and the shares of {@link IParams} when
   *   absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCricketBatPart(params);
  }
}
