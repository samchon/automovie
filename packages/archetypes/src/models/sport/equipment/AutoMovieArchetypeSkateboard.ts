import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SKATEBOARD_MODELS } from "../../../internal/sport-implements/SKATEBOARD_MODELS";
import { SKATEBOARD_REFERENCE } from "../../../internal/sport-implements/SKATEBOARD_REFERENCE";
import { SKATEBOARD_UNITS } from "../../../internal/sport-implements/SKATEBOARD_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRAWINGS } from "../../../internal/sport-implements/SPORT_DRAWINGS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createSkateboardArchetype } from "../../../internal/sport-implements/createSkateboardArchetype";
import { declareSkateboardPart } from "../../../internal/sport-parts/declareSkateboardPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A skateboard with its trucks and wheels. */
export namespace AutoMovieArchetypeSkateboard {
  /**
   * A skateboard standing on its wheels, its nose toward `-Z`.
   *
   * Its deck is one of the maker's two decks read, the model given or one drawn
   * from the seed, or a `specimen` of the author's own width, length and
   * wheelbase. A flat middle carries both trucks and ends in a kicked nose and
   * tail with rounded corners. Each truck holds its axle under the deck and
   * turns about its pivot when the deck leans over it, which steers its axle
   * into the lean. Each of the four wheels spins. A size the author does not
   * state is the reference's.
   *
   * Use `detail: "high"` for round kicks, trucks with their hanger, axle and bushings, and
   * wheels with lips and bearings.
   *
   * @param params The deck, the weight and any size the author states.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSkateboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSkateboard.Affordance,
    AutoMovieArchetypeSkateboard.Dimension
  > {
    const { detail, ...board } = params;
    return dressModel(
      createSkateboardArchetype(board, seed),
      detail,
      SPORT_DRESSES.skateboard,
      () => SPORT_DRAWINGS.skateboard,
    );
  }

  /**
   * The decks read, each named by its width by length in inches:
   *
   * - `7.75x31.75`: Powell Peralta's Kilian Martin Wolf 4, 7.75 by 31.75 in, with
   *   a 14 in wheelbase.
   * - `8.5x33.5`: Powell Peralta's Chin Mask, 8.5 by 33.5 in, with a 15 in
   *   wheelbase.
   */
  export type Model = keyof typeof SKATEBOARD_MODELS;

  /** What a size is where the author states none. */
  export const REFERENCE = {
    ...SKATEBOARD_REFERENCE,
    mass: 3,
    tread: 0.032,
    baseplate: 0.08,
  } as const;

  /**
   * Each deck's width, length and wheelbase, metres: Powell
   * Peralta's 7.75 x 31.75 in with a 14 in wheelbase and 8.5 x 33.5 in with a
   * 15 in wheelbase
   * (https://powell-peralta.com/powell-peralta-kilian-martin-wolf-4-skateboard-deck-7-75-x-31-75,
   * https://powell-peralta.com/powell-peralta-chin-mask-skateboard-deck-black-8-5-x-33-5).
   */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = SKATEBOARD_MODELS;

  /**
   * The affordance ids. Left and right are those of a board that rolls nose
   * first, so its left is `-X`.
   *
   * - `top`: the flat deck's top at its centre, an unrotated surface frame with
   *   `+Y` up, the deck's `width` along `X` and the flat's length along `Z`.
   * - `nose`, `tail`: the upper edges of the kicked ends on `-Z` and `+Z`,
   *   ledges as long as the straight run between an end's rounded corners, with
   *   `+Y` out of the end's top, `+X` along the edge and `+Z` out from the deck.
   * - `frontStance`, `rearStance`: the deck's top over the front (`-Z`) and back
   *   (`+Z`) axles, where a rider's feet stand while riding; each is the deck's
   *   width along `X` and a truck's `baseplate` along `Z`.
   * - `tailFace`: the lower edge of the tail's end, framed as `tail`, which
   *   meets the ground when the tail is struck down.
   * - `tailStance`: the tail's top `pop` before its end, where the rear foot's
   *   ball stands to strike it down.
   * - `frontLeftWheelRest`, `frontRightWheelRest`, `rearLeftWheelRest`,
   *   `rearRightWheelRest`: each wheel's lowest line, on the ground under its axle
   *   at the front (`-Z`) or back (`+Z`). Each is a ledge with `+Y` up, one
   *   `tread` long along `X`. It leans with its truck and does not spin.
   * - `frontLean`, `backLean`: the trucks' joints, degrees about a pivot that
   *   runs up and toward the truck's own end of the board. A deck leaned to the
   *   right has the front truck at a negative and the back one at a positive
   *   turn of the same size, and rolls round to the right.
   * - `front-left-spin`, `front-right-spin`, `back-left-spin`,
   *   `back-right-spin`: the wheels' joints, degrees; a positive turn rolls the
   *   board nose first.
   */
  export type Affordance =
    | "top"
    | "nose"
    | "tail"
    | "frontStance"
    | "rearStance"
    | "tailFace"
    | "tailStance"
    | `${"front" | "back"}Lean`
    | `${"front" | "back"}-${"left" | "right"}-spin`
    | `${"front" | "rear"}${"Left" | "Right"}WheelRest`;

  /**
   * The dimensions:
   *
   * - `width`, `length`, `wheelbase`: the deck's, metres, its model's.
   * - `thickness`: the deck, metres.
   * - `truck`: a truck's height from the deck's underside to the axle, metres.
   * - `wheel`, `tread`: a wheel's diameter and width, metres.
   * - `baseplate`: a truck's length along the deck, metres.
   * - `nose`, `tail`: how far each kicked end runs out from the flat deck,
   *   measured along it, metres.
   * - `kick`: how steeply the ends rise, degrees.
   * - `corner`: the radius of an end's two corners, metres.
   * - `pop`: how far before the tail's end the popping foot stands, metres.
   * - `lean`: how far a truck turns about its pivot either way, degrees.
   * - `pivot`: how steeply that pivot's axis rises, degrees. A low axis steers
   *   little for a lean, a steep one much.
   * - `noseReach`, `tailReach`: what each end adds to the board's `length`,
   *   metres, which the compiler works out.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "length"
    | "wheelbase"
    | "thickness"
    | "truck"
    | "wheel"
    | "tread"
    | "baseplate"
    | "nose"
    | "tail"
    | "kick"
    | "corner"
    | "pop"
    | "lean"
    | "pivot"
    | "noseReach"
    | "tailReach"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SKATEBOARD_UNITS;

  /** The sizes that are the reference's unless the author states them. */
  export type Free = Exclude<
    Dimension,
    | "width"
    | "length"
    | "wheelbase"
    | "tread"
    | "baseplate"
    | "noseReach"
    | "tailReach"
    | "mass"
  >;

  /**
   * The parts that have a color of their own:
   *
   * - `deck`, `trucks`, `wheels`: each its own.
   */
  export type Colored = "deck" | "trucks" | "wheels";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.skateboard;

  /**
   * The parameters: the deck, the weight and any size the author states. A
   * `specimen` states its `width`, `length` and `wheelbase`; a read deck brings
   * its own.
   */
  export interface IParams
    extends
      Partial<Record<Free | "width" | "length" | "wheelbase", number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    mass: number;
    tread: number;
    baseplate: number;
    /** Which deck; one of the read decks, drawn from the seed, when absent. */
    model?: Model | "specimen";

    /** The model's id, unique in a scene; `skateboard` when absent. */
    id?: string;
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Model>(SKATEBOARD_MODELS),
  } as const;

  /** A skateboard as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Free | "width" | "length" | "wheelbase" | "tread" | "baseplate", PartMeasure>>> {
    readonly model?: Model;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a skateboard as one part standing on its four wheels at `base`, nose toward `-Z`.
   *
   * Exposes truck lean controls `frontLean`/`backLean`, wheel spin controls
   * `front-left-spin`..`back-right-spin` and all deck and wheel-rest sites.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSkateboardPart(params);
  }
}
