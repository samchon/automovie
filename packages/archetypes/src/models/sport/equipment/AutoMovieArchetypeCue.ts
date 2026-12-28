import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import{ kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CUE_BANDS } from "../../../internal/sport-implements/CUE_BANDS";
import { CUE_BUTTS } from "../../../internal/sport-implements/CUE_BUTTS";
import { CUE_REFERENCE } from "../../../internal/sport-implements/CUE_REFERENCE";
import { CUE_SHAFTS } from "../../../internal/sport-implements/CUE_SHAFTS";
import { CUE_UNITS } from "../../../internal/sport-implements/CUE_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createCueArchetype } from "../../../internal/sport-implements/createCueArchetype";
import { declareCuePart } from "../../../internal/sport-parts/declareCuePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a pool cue of two pieces. */
export namespace AutoMovieArchetypeCue {
  /**
   * A two-piece pool cue, its butt's end resting on the floor and its axis level
   * along `X`, the joint over the origin and the tip toward `+X`.
   *
   * The butt narrows from one of Viking's diameters to the joint, and the shaft
   * from the joint to one of McDermott's tip diameters, each given or drawn from
   * the seed. The two are screwed together by a pin, and `piece` declares either
   * half of a cue that has been taken apart, in the place it has in the whole.
   * `butt` is the butt, a handle the back hand closes on, its diameter at the
   * middle the aperture; `grip` the shaft, a bar the bridge hand guides; `tip`
   * the tip, the working point whose `+Y` runs out along the cue toward the ball.
   *
   * Use `detail: "high"` for a domed tip, ringed collars and a threaded pin.
   *
   * @param params The butt, the shaft and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeCue.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCue.Affordance,
    AutoMovieArchetypeCue.Dimension
  > {
    const { detail, ...cue } = params;
    return dressModel(createCueArchetype(cue, seed), detail, SPORT_DRESSES.cue);
  }
  /**
   * The affordance ids:
   *
   * - `butt`: the butt, a handle.
   * - `grip`: the shaft, a bar the bridge guides.
   * - `tip`: the tip, the working point, `+Y` along the cue.
   */
  export type Affordance = "butt" | "grip" | "tip";

  /**
   * The free dimensions:
   *
   * - `butt`: the butt's diameter at its end, metres.
   * - `tip`: the tip's diameter, metres.
   * - `mass`: kilograms, of the whole cue or of the half that is declared.
   * - a {@link Shape}.
   */
  export type Dimension = Shape | "butt" | "tip" | "mass";

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `length`, `buttLength`: the whole cue's and the butt's to the joint.
   * - `joint`: the diameter where the halves meet.
   * - `collar`: how long the metal at either half's end is, and the pin.
   * - `pin`: the pin's diameter.
   * - `taper`: over how much of its end the shaft is as thin as the tip.
   * - `ferrule`, `leather`: how long the ferrule and the tip on it are.
   */
  export type Shape =
    | "length"
    | "buttLength"
    | "joint"
    | "collar"
    | "pin"
    | "taper"
    | "ferrule"
    | "leather";

  /** What such a size is where the author states none. */
  export const REFERENCE: Readonly<Record<Shape, number>> = CUE_REFERENCE;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CUE_UNITS;

  /** Viking's butt diameters. */
  export type Butt = "standard" | "skinny" | "average";

  /**
   * Each butt's diameter, metres: Viking's "standard butt
   * diameter on all Viking cues measures a highly versatile and
   * industry-standard 1.25"" (https://vikingcue.com/custom-materials-1), its
   * "SKINNY" option "about 1.205"" and the "Average Standard Size of 1.295""
   * (https://www.vikingcue.com/new-skinny-cues-for-2016/).
   */
  export const BUTTS: Readonly<
    Record<Butt, Readonly<Partial<Record<Dimension, number>>>>
  > = CUE_BUTTS;

  /** McDermott's shaft tip diameters. */
  export type Shaft = keyof typeof CUE_SHAFTS;

  /**
   * Each shaft's tip diameter, metres: McDermott's shaft
   * overview's 11.5, 12, 12.5 and 13 mm
   * (https://mcdermottcue.com/mcdermott_shaft_overview.php), each within WPA
   * Recommended Equipment Specifications 17's 14 mm at most
   * (https://wpapool.com/wp-content/uploads/2024/01/RECOMMENDED-EQUIPMENT-SPECIFICATIONS.pdf).
   */
  export const SHAFTS: Readonly<
    Record<Shaft, Readonly<Partial<Record<Dimension, number>>>>
  > = CUE_SHAFTS;

  /**
   * The parts that have a color of their own:
   *
   * - `butt`, `shaft`: the two lengths.
   * - `joint`, `pin`: the collars where they meet, and the screw between them.
   * - `ferrule`, `tip`: the end at the ball.
   */
  export type Colored = "butt" | "joint" | "pin" | "shaft" | "ferrule" | "tip";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.cue;

  /**
   * The parameters: the butt, the shaft, and any free dimension the author states.
   * The WPA asks for a cue at least 40 in long, which binds no stated length.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Viking's butt size, which sets `butt`; drawn from the seed when absent. */
    buttSize?: Butt | "specimen";

    /** McDermott's shaft; drawn from the seed when absent. */
    shaft?: Shaft | "specimen";

    /**
     * The whole cue, or one half of it unscrewed; `whole` when absent. A half's
     * mass is the author's to state.
     */
    piece?: "whole" | "butt" | "shaft";

    /** The model's id, unique in a scene; `cue` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<
    Partial<Record<Exclude<Dimension, "butt" | "tip">, IAutoMovieModelBand>>
  > = CUE_BANDS;

  /** A cue, or half of one, that is one part, its sizes in metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Viking's butt size, which gives `butt` where it is not stated; `standard` when absent. */
    readonly buttSize?: Butt;

    /** McDermott's shaft, which gives `tip` where it is not stated; `13mm` when absent. */
    readonly shaft?: Shaft;

    /** The whole cue, or one half of it unscrewed; `whole` when absent. */
    readonly piece?: "whole" | "butt" | "shaft";

    /** Of what is declared, kilograms; a lone half weighs as maple and metal when absent. */
    readonly massKg?: PartMeasure;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a pool cue as one part that lies along `X`, its joint over `base` and its tip
   * toward `+X`.
   *
   * The back hand closes on `buttGrip` and the bridge guides `shaftGrip`, each taken from
   * `+Z`. `tip` is the working end, `+Y` out along the cue.
   *
   * @param params The butt, the shaft and the sizes; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCuePart(params);
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    buttSize: kindsOf<Butt>({
      standard: true,
      skinny: true,
      average: true,
    }),
    shaft: kindsOf<Shaft>(CUE_SHAFTS),
  } as const;
}
