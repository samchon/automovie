import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBend,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import{ POLO_MALLET_REFERENCE } from "../../../internal/sport-implements/POLO_MALLET_REFERENCE";
import { POLO_MALLET_UNITS } from "../../../internal/sport-implements/POLO_MALLET_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRAWINGS } from "../../../internal/sport-implements/SPORT_DRAWINGS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createPoloMalletArchetype } from "../../../internal/sport-implements/createPoloMalletArchetype";
import { declarePoloMalletPart } from "../../../internal/sport-parts/declarePoloMalletPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The mallet a polo player strikes the ball with from the saddle. */
export namespace AutoMovieArchetypePoloMallet {
  /**
   * The affordance ids:
   *
   * - `grip`: the grip, taken from `-Z`, its length along the shaft.
   * - `sling`: the wrist loop at the grip's end.
   * - `head`: the head's centre, its `+Y` down the shaft's line out of the
   *   mallet.
   * - `face`: the head's forehand side toward `+Z`.
   * - `whip<k>`: the cane's hinges from the head up, which goes along with the
   *   lowest link; only with a measured `whip`.
   */
  export type Affordance =
    | "grip"
    | "sling"
    | "head"
    | "face"
    | `whip${number}`;

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the head's underside to the grip's end, measured with the head
   *   level.
   * - `headLength`: the head from end to end.
   * - `headDiameter`: the head across.
   * - `headLean`: degrees the head's end at `+X` rises from a right angle to the
   *   cane; level when absent.
   * - `caneDiameter`: the cane's.
   * - `gripLength`, `gripDiameter`: the grip's.
   * - `slingHeight`: the wrist loop from the grip's end down.
   * - `slingDiameter`: its cord's.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "headLength"
    | "headDiameter"
    | "headLean"
    | "caneDiameter"
    | "gripLength"
    | "gripDiameter"
    | "slingHeight"
    | "slingDiameter"
    | "mass";
  /**
   * The parts that have a color of their own:
   *
   * - `head`, `cane`, `grip`, `sling`: each its own.
   */
  export type Colored = "head" | "cane" | "grip" | "sling";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.poloMallet;

  /** The parameters: the sizes of one mallet, as its author measured it. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Density relative to the unweighted parts of this model. */
    headDensity: number;
    caneDiameter: number;
    gripLength: number;
    slingHeight: number;
    length: number;
    headLength: number;
    headDiameter: number;
    gripDiameter: number;
    mass: number;
    /**
     * How the cane whips, as measured: the length that bends from the head up, and
     * how near its ends come. Absent, the cane is stiff.
     */
    whip?: Omit<IAutoMovieModelBend, "id" | "part" | "about">;
    /** The model's id, unique in a scene; `poloMallet` when absent. */
    id?: string;
  }

  /**
   * A polo mallet: a cane shaft with a rubber-wrapped grip and a wrist sling at
   * its top, and a cigar-shaped head set across its foot, struck with the
   * head's long side.
   *
   * It stands on its head at the origin, the shaft straight up along `+Y` to
   * the grip's end, the head lying along `X`. `grip` is the grip the hand
   * closes on; `sling` the loop at the grip's end the wrist passes through;
   * `head` the head's centre, its `+Y` running out of the mallet down the
   * shaft's line, the point a swing carries through the ball;
   * `face` the head's side toward `+Z`, its `+Y` out of it, the striking side
   * of a forehand (a backhand strikes with the other side). A cane with a
   * measured `whip` bends about `X`, fore and aft of the swing.
   *
   * Use `detail: "high"` for a round-ended head with turned rings and a wound grip.
   *
   * @param params Any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePoloMallet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePoloMallet.Affordance,
    AutoMovieArchetypePoloMallet.Dimension
  > {
    const { detail, ...mallet } = params;
    return dressModel(
      createPoloMalletArchetype(mallet, seed),
      detail,
      SPORT_DRESSES.poloMallet,
      () => SPORT_DRAWINGS.poloMallet,
    );
  }

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = POLO_MALLET_UNITS;
  /** What a dimension is where the author states none. */
  export const REFERENCE = {
    ...POLO_MALLET_REFERENCE,
    headDensity: 1.2,
    caneDiameter: 0.014,
    gripLength: 0.2,
    slingHeight: 0.12,
    length: 1.2192,
    headLength: 0.21,
    headDiameter: 0.045,
    gripDiameter: 0.025,
    mass: 0.45,
  } as const;

  /** A mallet that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The mallet, kilograms; 0.45 when absent. */
    readonly massKg?: PartMeasure;

    /** Its head alone, kilograms; 0.2 when absent, estimated. */
    readonly headKg?: PartMeasure;

    /** How the cane whips; stiff when absent. */
    readonly whip?: {
      /** How much of the cane bends, from the axis of the head up, metres. */
      readonly length: PartMeasure;

      /** How far its direction may turn over that length, degrees either way. */
      readonly turn: PartMeasure;

      /**
       * The straight links that it bends in, on one hinge `whip<k>` fewer; 8 when absent.
       *
       * @type uint32
       * @minimum 1
       */
      readonly links?: number;
    };

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a polo mallet as one part that stands on its head over `base`, as {@link create}
   * describes it.
   *
   * A cane that whips has the controls `whip1`, nearest the head, up to the grip, in degrees
   * about `+X`. The grip stays where it is and the head swings with the lowest link. The sites
   * are those of {@link Affordance}.
   *
   * @param params The sizes; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePoloMalletPart(params);
  }
}
