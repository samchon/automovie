import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { SCARF_REFERENCE } from "../../../internal/scarf/SCARF_REFERENCE";
import { SCARF_UNITS } from "../../../internal/scarf/SCARF_UNITS";
import { createScarfArchetype } from "../../../internal/scarf/createScarfArchetype";
import { declareScarfPart } from "../../../internal/scarf/declareScarfPart";

/** Declares a long woven scarf, lying flat or worn. */
export namespace AutoMovieArchetypeScarf {
  /**
   * Declare a scarf in the way `drape` lays it.
   *
   * `flat` lies on Y zero, its width along `X` and its length along `Z`, its left
   * end toward `+Z`. With its measured `sheet` it is limp and nothing holds it, so
   * hands that take its places lay it round a neck and tie it. Without, it is a
   * stiff strip.
   *
   * The other drapes stand as they are worn, the wearer facing `+Z`: a gathered
   * roll round the neck with both ends hanging straight down in front. Several
   * wraps are drawn as the one roll they gather to, which keeps its form. The ends
   * are limp once their cloth is measured.
   *
   * @param params Source location, optional scene ID, drape and its authored
   *   dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeScarf.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeScarf.Affordance,
    AutoMovieArchetypeScarf.Dimension
  > {
    return createScarfArchetype(params, seed);
  }

  /**
   * How the scarf lies:
   *
   * - `flat`: spread out, not worn.
   * - `drapedOpen`: laid over the nape, open in front.
   * - `singleLoop`: laid over the nape with one end wrapped once more round.
   * - `parisKnot`: folded in half round the neck, both ends drawn through the
   *   fold in front.
   */
  export type Drape = "flat" | "drapedOpen" | "singleLoop" | "parisKnot";

  /**
   * Places:
   *
   * - `wear`: flat, the underside of the middle, laid on a nape; worn, the middle
   *   of the roll, `+Y` up, which comes to the middle of the neck.
   * - `neckFront`: the edge halfway to the left end of a flat scarf, which lies in
   *   front of the neck once the scarf is on; the front of a `singleLoop`'s roll.
   * - `knot`: the edge halfway to the right end of a flat scarf, where the ends are
   *   tied; the front of a `parisKnot`'s knot.
   * - `leftTail`, `rightTail`: the ends, toward `+Z` and `-Z` when flat and hanging
   *   on the wearer's left (`+X`) and right when worn. A `parisKnot` hangs the
   *   left end before the right one.
   * - `leftRoot`, `rightRoot`: where a worn end leaves the roll or the knot.
   */
  export type Affordance =
    | "wear"
    | "neckFront"
    | "leftTail"
    | "rightTail"
    | "leftRoot"
    | "rightRoot"
    | "knot";

  /**
   * `length`, `width` and `thickness` of the flat cloth in metres and `arealMass`
   * in kilograms a square metre.
   *
   * A worn scarf adds, in metres, the `neckRadius` its roll goes round, the
   * roll's own `gatherDiameter`, the `tailWidth` its ends are folded to and how
   * far the left end hangs below the roll, or below a `parisKnot`'s knot,
   * `leftTailLength`. `knotSize` is the edge of the knot and `knotCut` how much of
   * its corners is cut, an estimated eighth of it while not stated. Neither the
   * roll nor the knot enters the neck.
   *
   * The compiler measures `wrapRadius`, which runs to the middle of the roll,
   * `wound`, the cloth that goes round it, and `rightTailLength`, what the neck
   * and the left end leave of the length.
   */
  export type Dimension =
    | "length"
    | "width"
    | "thickness"
    | "arealMass"
    | "neckRadius"
    | "gatherDiameter"
    | "tailWidth"
    | "leftTailLength"
    | "rightTailLength"
    | "knotSize"
    | "knotCut"
    | "wrapRadius"
    | "wound";

  /** Source location, optional scene ID and the cloth itself. */
  export interface ICloth extends Record<
    "length" | "width" | "thickness" | "arealMass",
    number
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `scarf`. */
    id?: string;

    /** Color of the cloth, as `#rrggbb`; a dark red when absent. */
    color?: string;

    /**
     * What was measured of the cloth, its warp along the `length`. A flat scarf is
     * then limp as a whole and a worn one at its ends. Absent, it is stiff.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** A scarf spread out flat. */
  export interface IFlatParams extends ICloth {
    /** How the scarf lies. */
    drape: "flat";
  }

  /** What every scarf round a neck states. */
  export interface IRound
    extends
      ICloth,
      Record<
        "neckRadius" | "gatherDiameter" | "tailWidth" | "leftTailLength",
        number
      > {
    /**
     * Degrees the cloth goes round the neck, every wrap counted. Absent, `300` for
     * `drapedOpen`, whose roll ends as far on either side of the front, `660` for
     * `singleLoop` and `720` for `parisKnot`.
     *
     * @exclusiveMinimum 0
     */
    turn?: number;
  }

  /** A scarf over the nape or wrapped round the neck. */
  export interface ILooseParams extends IRound {
    /** How the scarf lies. */
    drape: "drapedOpen" | "singleLoop";
  }

  /** A scarf folded in half and drawn through itself. */
  export interface IKnottedParams extends IRound {
    /** How the scarf lies. */
    drape: "parisKnot";

    /** Edge of the knot, metres. */
    knotSize: number;

    /** How much of the knot's corners is cut, metres. */
    knotCut?: number;
  }

  /** A scarf as it is worn. */
  export type IWornParams = ILooseParams | IKnottedParams;

  /** The drape and every authored dimension it has. */
  export type IParams = IFlatParams | IWornParams;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SCARF_UNITS;

  /** No range is measured; the author states every value. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    drape: ["flat", "drapedOpen", "singleLoop", "parisKnot"] as readonly Drape[],
  } as const;

  /**
   * One layout of each drape for display and for callers without a measured
   * scarf. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE = SCARF_REFERENCE;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Shared part inputs for any scarf drape. */
  export interface IPartCloth {
    readonly length?: PartMeasure;
    readonly width?: PartMeasure;
    readonly thickness?: PartMeasure;
    /** Kilograms per square metre, or the parent draw's measure of the cloth. */
    readonly arealMass?: PartMeasure;
    readonly color?: string;
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    readonly kg?: number;
  }

  /** Part inputs for any scarf drape. */
  export type IPartParams =
    | (IPartCloth & { readonly drape?: "flat" })
    | (IPartCloth & {
        readonly drape: "drapedOpen" | "singleLoop";
        readonly neckRadius?: PartMeasure;
        readonly gatherDiameter?: PartMeasure;
        readonly tailWidth?: PartMeasure;
        readonly leftTailLength?: PartMeasure;
        readonly turn?: number;
      })
    | (IPartCloth & {
        readonly drape: "parisKnot";
        readonly neckRadius?: PartMeasure;
        readonly gatherDiameter?: PartMeasure;
        readonly tailWidth?: PartMeasure;
        readonly leftTailLength?: PartMeasure;
        readonly knotSize?: PartMeasure;
        readonly knotCut?: PartMeasure;
        readonly turn?: number;
      });

  /** Declare a flat or worn woven scarf as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareScarfPart(params, REFERENCE);
  }
}
