import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareHeadphonesPart } from "../../../internal/device-forms/declareHeadphonesPart";
import { HEADPHONES_BUILD } from "../../../internal/headphones/HEADPHONES_BUILD";
import { HEADPHONES_COLORS } from "../../../internal/headphones/HEADPHONES_COLORS";
import { HEADPHONES_UNITS } from "../../../internal/headphones/HEADPHONES_UNITS";
import { createHeadphonesArchetype } from "../../../internal/headphones/createHeadphonesArchetype";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares over-ear and on-ear headphones with a sliding band. */
export namespace AutoMovieArchetypeHeadphones {
  /**
   * Declare headphones standing on their cups, the band above them and the left
   * cup toward `+X`.
   *
   * @param params The required kind, source location, optional scene ID and the
   *   authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHeadphones.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHeadphones.Affordance,
    AutoMovieArchetypeHeadphones.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createHeadphonesArchetype(own, seed),
      detail,
      PROP_DETAILS.headphones,
    );
  }

  /**
   * Headphones as a composable part, at the sizes of {@link REFERENCE} where the author states
   * no other.
   *
   * They stand as {@link create} stands them, and their places have the names of
   * {@link Affordance}. A reference mass holds for the reference sizes and pads, and any other
   * pair weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHeadphonesPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** `overEar` when absent. */
    readonly kind?: Kind;

    /** The form of the pads, that of the kind when absent. */
    readonly pads?: "ring" | "flat";

    /**
     * Outward travel of each ear seat with the arms at rest, metres. The control `spread` turns each
     * link of the band from 0 until both cups are there; stiff when absent.
     */
    readonly spread?: PartMeasure;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole pair, kilograms. */
    readonly kg?: number;
  }

  /** Circumaural cups with ring cushions, or supra-aural flat pads. */
  export type Kind = "overEar" | "onEar";

  /**
   * Places and controls:
   *
   * - `headWear`: the inside of the band's top, facing down onto a crown.
   * - `neckWear`: the middle between the arms, where the band rests behind a neck
   *   that runs along `+Z`.
   * - `leftCup`, `rightCup`: the hand grips across the cups' outer faces.
   * - `headband`: the carry grip at the top.
   * - `leftEarSeat`, `rightEarSeat`: the face of each pad, facing inward.
   * - `headbandStretch`: the band sliding up out of its arms. On a band with a
   *   `spread` the left arm slides down out of it, and the right one follows as
   *   `headbandStretchRight`.
   * - `cupSwivel`: the left cup turning flat, its pad away from the chin, which
   *   the right cup follows as `cupSwivelRight`.
   */
  export type Affordance =
    | "headWear"
    | "neckWear"
    | "leftCup"
    | "rightCup"
    | "headband"
    | "leftEarSeat"
    | "rightEarSeat"
    | "headbandStretch"
    | "headbandStretchRight"
    | "cupSwivel"
    | "cupSwivelRight";

  /**
   * In metres: `width` is the room between the two ear pads as worn, `bandHeight`
   * the rise from the top of the cups to the band's middle line, `bandThickness`
   * the band's radius and `stretch` how far the band slides up. `cupDepth` does
   * not count the pad. `swivel` is in degrees and `mass` in kilograms.
   */
  export type AuthoredDimension =
    | "width"
    | "cupDiameter"
    | "cupDepth"
    | "bandHeight"
    | "bandThickness"
    | "stretch"
    | "swivel"
    | "mass";

  /**
   * What the author measures, and two sizes that follow by estimated shares
   * where they are left out, metres: an ear pad's thickness (`padThickness`)
   * and the radius of the padding round the band's top (`crownPad`).
   */
  export type Dimension = AuthoredDimension | "padThickness" | "crownPad";

  /** What of headphones has a colour of its own. */
  export type Colored = keyof typeof HEADPHONES_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = HEADPHONES_COLORS;

  /** How headphones are made. */
  export interface IBuild {
    /** How far the band's sleeves reach down over the arms, in stretches. */
    sleeve: number;

    /** Radius of the arms, of the band's. */
    arm: number;

    /** The cup's shell from its outer face to its pad, at least two rows. */
    shell: readonly IRing[];

    /** How much of the arch the padding covers about its top, degrees. */
    crown: number;

    /** Density of the foam pads, of the other parts'. */
    foam: number;
  }

  /** One ring of a cup's shell. */
  export interface IRing {
    /** Its place, of the cup's depth. */
    at: number;

    /** Its radius, of the cup's. */
    radius: number;
  }

  /** The build of headphones whose author states none; all of it is an estimate. */
  export const BUILD: Readonly<IBuild> = HEADPHONES_BUILD;

  /** Kind, source location, optional scene ID and the authored dimensions. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Record<AuthoredDimension, number> {
    /** Selects the form of the pads. */
    kind: Kind;

    /**
     * The form of the pads: a `ring` round an ear or a `flat` disc on it. Left out,
     * it is that of the kind.
     */
    pads?: "ring" | "flat";

    /** What they are made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `headphones`. */
    id?: string;
    /** An ear pad's thickness; a quarter of `cupDiameter` when left out. */
    padThickness?: number;
    /** Radius of the band's padding; 1.5 of `bandThickness` when left out. */
    crownPad?: number;

    /**
     * Outward travel of each ear seat with the arms at rest, metres. The channel `spread` then
     * widens the band from 0 to 1; stiff when absent.
     */
    spread?: number;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HEADPHONES_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { overEar: {}, onEar: {} };

  /**
   * One layout of each kind, for display and for callers without a measured
   * pair. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<AuthoredDimension, number>>>
  > = {
    overEar: {
      width: 0.15,
      cupDiameter: 0.09,
      cupDepth: 0.03,
      bandHeight: 0.105,
      bandThickness: 0.005,
      stretch: 0.015,
      swivel: 90,
      mass: 0.27,
    },
    onEar: {
      width: 0.15,
      cupDiameter: 0.066,
      cupDepth: 0.024,
      bandHeight: 0.115,
      bandThickness: 0.004,
      stretch: 0.015,
      swivel: 90,
      mass: 0.19,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      overEar: true,
      onEar: true,
    }),
  } as const;
}
