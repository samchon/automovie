import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { kindsOf } from "../../internal/templates/props-equipment/legacy/authored-measures/kindsOf";

import { JEWELRY_COLORS } from "../../internal/templates/props-equipment/legacy/jewelry-small/JEWELRY_COLORS";

import { JEWELRY_UNITS } from "../../internal/templates/props-equipment/legacy/jewelry-small/JEWELRY_UNITS";

import { declareJewelrySmallPart } from "../../internal/templates/props-equipment/legacy/jewelry-small/declareJewelrySmallPart";


export namespace AutoMovieArchetypeJewelrySmall {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
  }
/** The three pieces. */
  export type Kind = "earring" | "bracelet" | "decorativeHairpin";

  /**
   * Places:
   *
   * - `leftLobeWear` or `rightLobeWear`: the inside top of an earring's hoop,
   *   by the ear it is made for.
   * - `wristWear`: a bangle's opening.
   * - `hairWear`: the tips of a hairpin's prongs, which point into the hair.
   * - `grip`: the stone, the bangle's front or the ornament.
   * - `dropSwing`: an earring's drop swinging fore and aft about its hoop.
   *
   * An earring's hoop is closed: it has no clasp and is worn as it stands.
   */
  export type Affordance =
    | "leftLobeWear"
    | "rightLobeWear"
    | "wristWear"
    | "hairWear"
    | "grip"
    | "dropSwing";

  /**
   * Lengths in metres, `swing` in degrees and `mass` in kilograms.
   *
   * An earring's `swing` is its drop's to either side, and a hairpin's
   * `prongSpacing` lies between the middles of its prongs. Both may be left out.
   */
  export type Dimension =
    | "hoopDiameter"
    | "dropLength"
    | "stoneDiameter"
    | "wire"
    | "diameter"
    | "length"
    | "ornamentDiameter"
    | "prongSpacing"
    | "swing"
    | "mass";

  /** What of the jewelry has a colour of its own. */
  export type Colored = keyof typeof JEWELRY_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = JEWELRY_COLORS;

  /** The earring's parameters. */
  export interface IEarringParams
    extends IBase,
      Record<
        "hoopDiameter" | "dropLength" | "stoneDiameter" | "wire" | "mass",
        number
      >,
      IDetailOptions {
    /** Selects the earring. */
    kind: "earring";

    /** The ear that wears it. */
    side: "left" | "right";
    /** The drop's swing to either side; 60 degrees when left out. */
    swing?: number;
  }

  /** The bracelet's parameters. */
  export interface IBraceletParams
    extends IBase, Record<"diameter" | "wire" | "mass", number> {
    /** Selects the bracelet. */
    kind: "bracelet";
  }

  /** The hairpin's parameters. */
  export interface IHairpinParams
    extends
      IBase,
      Record<"length" | "wire" | "ornamentDiameter" | "mass", number>,
      IDetailOptions {
    /** Selects the hairpin. */
    kind: "decorativeHairpin";
    /** Between the prongs; half of `ornamentDiameter` when left out. */
    prongSpacing?: number;
  }

  /** Parameters of any kind. */
  export type IParams = IEarringParams | IBraceletParams | IHairpinParams;

  interface IBase {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to the kind's name. */
    id?: string;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    JEWELRY_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { earring: {}, bracelet: {}, decorativeHairpin: {} };

  /**
   * One layout of each kind, for display and for callers without a measured
   * specimen. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: {
    readonly earring: Omit<IEarringParams, "kind" | "location" | "id" | "side">;
    readonly bracelet: Omit<IBraceletParams, "kind" | "location" | "id">;
    readonly decorativeHairpin: Omit<
      IHairpinParams,
      "kind" | "location" | "id"
    >;
  } = {
    earring: {
      hoopDiameter: 0.015,
      dropLength: 0.02,
      stoneDiameter: 0.008,
      wire: 0.001,
      mass: 0.003,
    },
    bracelet: { diameter: 0.07, wire: 0.004, mass: 0.02 },
    decorativeHairpin: {
      length: 0.09,
      wire: 0.0015,
      ornamentDiameter: 0.018,
      mass: 0.008,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      earring: true,
      bracelet: true,
      decorativeHairpin: true,
    }),
  } as const;

  /** A size of a part in metres or degrees, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Shared part inputs for small jewelry. */
  export interface IPartShared
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /** Part inputs for an earring, bracelet or decorative hairpin. */
  export type IPartParams =
    | (IPartShared & {
        readonly kind?: "earring";
        readonly side?: "left" | "right";
      })
    | (IPartShared & {
        readonly kind: "bracelet";
      })
    | (IPartShared & {
        readonly kind: "decorativeHairpin";
      });

  /** Declare an earring, bracelet or decorative hairpin standing on `y = 0`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareJewelrySmallPart(params, REFERENCE);
  }
}
