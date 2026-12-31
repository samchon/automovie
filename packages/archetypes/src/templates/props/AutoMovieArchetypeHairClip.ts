import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { kindsOf } from "../../internal/templates/props-equipment/legacy/authored-measures/kindsOf";

import { HAIR_CLIP_BUILDS } from "../../internal/templates/props-equipment/legacy/hair-clip/HAIR_CLIP_BUILDS";
import { HAIR_CLIP_COLORS } from "../../internal/templates/props-equipment/legacy/hair-clip/HAIR_CLIP_COLORS";

import { HAIR_CLIP_UNITS } from "../../internal/templates/props-equipment/legacy/hair-clip/HAIR_CLIP_UNITS";

import { declareHairClipPart } from "../../internal/templates/props-equipment/legacy/hair-clip/declareHairClipPart";


export namespace AutoMovieArchetypeHairClip {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
  }
/** The three fasteners. */
  export type Kind = "clawClip" | "bobbyPin" | "headband";

  /**
   * Places and controls:
   *
   * - `leftGrip`, `rightGrip`, `wear`, `jawAngle`, `jawAngleRight`: the claw
   *   clip's wings, its underside and its two jaws.
   * - `grip`, `tip`: the bobby pin's bend and prong ends.
   * - `leftTip`, `rightTip`, `wear`: the headband's ends and inner top.
   */
  export type Affordance =
    | "leftGrip"
    | "rightGrip"
    | "wear"
    | "jawAngle"
    | "jawAngleRight"
    | "grip"
    | "tip"
    | "leftTip"
    | "rightTip";

  /**
   * `width`, `height`, `depth`, `length` and `thickness` in metres, `jawAngle`
   * in degrees and `mass` in kilograms.
   *
   * The clip's `width` is that of its closed teeth and its `depth` runs along
   * the hinge. The headband's `width` and `height` are the room inside it, the
   * height measured from its widest place up. `thickness` is the diameter of a
   * tooth, a wire or a band.
   *
   * The rest may be left out and then follow by estimated shares. For the clip,
   * `ring` is the height of the ring its closed teeth make, `wingWidth` a
   * wing's width along the hinge and `wingSpread` the distance of its upper
   * edge from the middle. For the pin, `crimp` is how far each crimp stands in
   * from its prong.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "length"
    | "thickness"
    | "jawAngle"
    | "ring"
    | "wingWidth"
    | "wingSpread"
    | "crimp"
    | "mass";

  /** What of the fasteners has a colour of its own. */
  export type Colored = keyof typeof HAIR_CLIP_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = HAIR_CLIP_COLORS;

  /** How a claw clip is made. */
  export interface IClawBuild {
    /**
     * Places of the left jaw's teeth along the hinge from its middle, of the clip's
     * depth. They pass between those of the right jaw.
     *
     * @minItems 1
     */
    leftTeeth: readonly number[];

    /**
     * Places of the right jaw's teeth.
     *
     * @minItems 1
     */
    rightTeeth: readonly number[];

    /** Diameter of the hinge's barrel, over the jaws' thickness. */
    barrel: number;
  }

  /** How a bobby pin is made. */
  export interface IBobbyBuild {
    /**
     * The corners of the crimped prong from the bend to its tip.
     *
     * @minItems 1
     */
    crimps: readonly ICrimp[];
  }

  /** One corner of a crimped prong. */
  export interface ICrimp {
    /** Its place along the pin, of the pin's length. */
    along: number;

    /** How far it stands in from the prong's own line, of the crimp's depth. */
    inward: IAutoMovieModelDeclaration.IBind<number, never>;
  }

  /** How a headband is made. */
  export interface IHeadbandBuild {
    /** How far each end closes in again below the widest place, degrees of the arch. */
    closing: number;
  }

  /** The build of each kind. */
  export interface IBuilds {
    /** A claw clip. */
    clawClip: IClawBuild;

    /** A bobby pin. */
    bobbyPin: IBobbyBuild;

    /** A headband. */
    headband: IHeadbandBuild;
  }

  /** The builds of fasteners whose author states none; all of it is an estimate. */
  export const BUILDS: Readonly<IBuilds> = HAIR_CLIP_BUILDS;

  /** The claw clip's parameters. */
  export interface IClawParams
    extends IBase,
      Record<
        "width" | "height" | "depth" | "thickness" | "jawAngle" | "mass",
        number
      >,
      IDetailOptions {
    /** Selects the claw clip. */
    kind: "clawClip";

    /** What the clip is made to, over {@link BUILDS}. */
    build?: Partial<IClawBuild>;

    /** Height of the ring of closed teeth; 0.6 of `height` when left out. */
    ring?: number;
    /** A wing's width along the hinge; 0.6 of `depth` when left out. */
    wingWidth?: number;
    /** A wing's upper edge from the middle; a quarter of `width` when left out. */
    wingSpread?: number;
  }

  /** The bobby pin's parameters. */
  export interface IBobbyParams
    extends IBase, Record<"width" | "length" | "thickness" | "mass", number> {
    /** Selects the bobby pin. */
    kind: "bobbyPin";

    /** What the pin is made to, over {@link BUILDS}. */
    build?: Partial<IBobbyBuild>;

    /** Depth of each crimp across the pin; 0.3 of `width` when left out. */
    crimp?: number;

    /**
     * How far the tip of the straight prong parts from the crimped one at the most,
     * metres. The channel `spread` then opens the pin from 0 to 1; stiff when absent.
     */
    spread?: number;
  }

  /** The headband's parameters. */
  export interface IHeadbandParams
    extends IBase, Record<"width" | "height" | "thickness" | "mass", number> {
    /** Selects the headband. */
    kind: "headband";

    /** What the band is made to, over {@link BUILDS}. */
    build?: Partial<IHeadbandBuild>;

    /**
     * How far each tip goes outward at the most, metres. The channel `spread` then
     * widens the arch from 0 to 1; stiff when absent.
     */
    spread?: number;
  }

  /** Parameters of any kind. */
  export type IParams = IClawParams | IBobbyParams | IHeadbandParams;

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
    HAIR_CLIP_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { clawClip: {}, bobbyPin: {}, headband: {} };

  /**
   * One layout of each kind, for display and for callers without a measured
   * specimen. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: {
    readonly clawClip: Omit<IClawParams, "kind" | "location" | "id">;
    readonly bobbyPin: Omit<IBobbyParams, "kind" | "location" | "id">;
    readonly headband: Omit<IHeadbandParams, "kind" | "location" | "id">;
  } = {
    clawClip: {
      width: 0.07,
      height: 0.04,
      depth: 0.04,
      thickness: 0.004,
      jawAngle: 25,
      mass: 0.015,
    },
    bobbyPin: {
      width: 0.006,
      length: 0.05,
      thickness: 0.001,
      mass: 0.0005,
    },
    headband: {
      width: 0.135,
      height: 0.115,
      thickness: 0.008,
      mass: 0.02,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      clawClip: true,
      bobbyPin: true,
      headband: true,
    }),
  } as const;

  /** A size of a part in metres or degrees, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Shared part inputs for hair fasteners. */
  export interface IPartShared
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the fastener, kilograms. */
    readonly kg?: number;
  }

  /** Part inputs for any hair fastener kind. */
  export type IPartParams =
    | (IPartShared & {
        readonly kind?: "clawClip";
        readonly build?: Partial<IClawBuild>;
      })
    | (IPartShared & {
        readonly kind: "bobbyPin";
        readonly build?: Partial<IBobbyBuild>;
        /** Maximum separation at the straight prong in metres, driven by spread from 0 to 1. */
        readonly spread?: PartMeasure;
      })
    | (IPartShared & {
        readonly kind: "headband";
        readonly build?: Partial<IHeadbandBuild>;
        /** Outward travel at either tip in metres, driven by spread from 0 to 1. */
        readonly spread?: PartMeasure;
      });

  /** Declare a claw clip, bobby pin or headband standing on `y = 0`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHairClipPart(params, REFERENCE);
  }
}
