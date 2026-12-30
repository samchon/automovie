import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { LARIAT_REFERENCE } from "../../../internal/sport-implements/LARIAT_REFERENCE";
import { LARIAT_UNITS } from "../../../internal/sport-implements/LARIAT_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { createLariatArchetype } from "../../../internal/sport-implements/createLariatArchetype";
import { declareLariatPart } from "../../../internal/sport-parts/declareLariatPart";

/** A lariat, lasso or catch rope: a loop that runs through an eye, with its coiled tail. */
export namespace AutoMovieArchetypeLariat {
  /**
   * The affordance ids:
   *
   * - `spoke`: the swinging hand's hold on loop and spoke together.
   * - `coils`: the tail the rein hand holds.
   * - `hondo`: the eye the loop runs through.
   * - `loop`: the loop's centre, its `+Y` the loop's normal.
   * - `close`: without `matter`, how far the hondo has run in and drawn the loop
   *   smaller, metres of its radius.
   * - `draw`: how far the hand and the coils went back for it; it follows `close`.
   * - `eye`, `tail`: with `matter`, where the loop and the spoke are fast to the hondo.
   */
  export type Affordance = "spoke" | "coils" | "hondo" | "loop" | "close" | "draw" | "eye" | "tail";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: the whole rope.
   * - `diameter`: the rope's.
   * - `loop`: the open loop's diameter.
   * - `spoke`: from the hondo to the hand.
   * - `hondoLength`: the eye from outside to outside.
   * - `coilRadius`: the coiled tail's, to the rope's middle.
   * - `slack`: from the swinging hand to the coil.
   * - `holdLength`: the rope one hand takes.
   * - `close`: how far the hondo runs in until the loop is as small as it; it follows
   *   from both.
   * - `givenDiameter`: of the rope that the stiff loop has given, a tenth less than the
   *   rope's until it is stated, so that the spoke hides it while there is none.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "loop"
    | "spoke"
    | "hondoLength"
    | "coilRadius"
    | "slack"
    | "holdLength"
    | "close"
    | "givenDiameter"
    | "mass";
  /**
   * The parts that have a color of their own:
   *
   * - `rope`: the loop, the spoke and the coils.
   * - `hondo`: the eye.
   */
  export type Colored = "hondo" | "rope";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.lariat;

  /** The parameters: the rope and how it is held, as its author measured it. */
  export interface IParams extends Partial<Record<Exclude<Dimension, "close">, number>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    length: number;
    diameter: number;
    loop: number;
    spoke: number;
    mass: number;
    hondoLength: number;
    coilRadius: number;
    /**
     * Whole turns in the tail coil.
     *
     * @type uint32
     * @minimum 1
     */
    turns: number;
    /**
     * How many straight lengths make up the loop and each turn of the coil, which are
     * also what a limp rope bends between; 16 when absent. A multiple of four has a
     * corner where the loop lies in the hondo.
     *
     * @type uint32
     * @minimum 4
     */
    lengths?: number;
    /** What was measured of the rope's section; absent, the rope is stiff. */
    matter?: IAutoMovieModelLine.IMatter;
    /** The model's id, unique in a scene; `lariat` when absent. */
    id?: string;
  }

  /**
   * A lariat, a roper's catch rope: a loop running through the hondo, the eye
   * tied at the rope's working end, the spoke from the hondo back to the
   * swinging hand, and the coiled tail the other hand holds with the reins.
   *
   * It lies open on the floor: the loop a circle centred over the origin, the
   * hondo an eye standing across it at its `+Z` point, the spoke running from it
   * along `+Z`, and the coils lying beyond. The loop passes over the eye's lower
   * strand, so it tips by one rope's thickness over its width. With its
   * `matter` the rope is limp and swings, flies and settles by its own weight. Without
   * it an act poses the stiff loop and draws it shut by `close`. `spoke` is
   * the swinging hand's hold, at the spoke's far end where the hand takes loop
   * and spoke together; `coils` is the tail the rein hand holds; `hondo` is the
   * eye; `loop` the loop's centre, its `+Y` the loop's normal.
   *
   * @param params Any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeLariat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLariat.Affordance,
    AutoMovieArchetypeLariat.Dimension
  > {
    return createLariatArchetype(params, seed);
  }

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LARIAT_UNITS;
  /** What a dimension is where the author states none. */
  export const REFERENCE = {
    ...LARIAT_REFERENCE,
    length: 10.668,
    diameter: 0.009525,
    loop: 1.2,
    spoke: 0.9,
    mass: 0.6,
    turns: 5,
    hondoLength: 0.06,
    coilRadius: 0.18,
  } as const;

  /** A lariat as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "close" | "givenDiameter">, PartMeasure>>> {
    readonly turns?: number;
    readonly lengths?: number;
    /** Measured cord hangs from the eye, with the coiled tail loose and no closing drive. */
    readonly matter?: IAutoMovieModelLine.IMatter;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare the rope, its handholds and eye. Without measured matter, `draw` follows `close`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLariatPart(params);
  }
}
