import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HAT_BUILD } from "../../../internal/hat-style/HAT_BUILD";
import { HAT_COLORS } from "../../../internal/hat-style/HAT_COLORS";
import { HAT_STYLES } from "../../../internal/hat-style/HAT_STYLES";
import { declareHatPart } from "../../../internal/hat-style/declareHatPart";
import { WORN_PROP_DRAW_BANDS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_UNITS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_UNITS";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import { createHatArchetype } from "../../../internal/wearable-geometry/createHatArchetype";

/** Constructs a brimmed hat, a baseball cap or a knitted beanie. */
export namespace AutoMovieArchetypeHat {
  /**
   * Build a hat with its crown toward `+Y`, the model's front toward `+Z`.
   *
   * `brimHat` is felt and stands on a circular brim.
   * `baseballCap` is a cloth dome with an arched visor standing forward.
   * `beanie` is a knitted dome on a turned-up cuff.
   *
   * @param params Source, style and measured dimensions for this item.
   * @param seed Stream for remaining catalogue measurements.
   * @returns A declaration with grip and wearing sites.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHat.Affordance,
    AutoMovieArchetypeHat.Dimension
  > {
    return createHatArchetype(params, seed);
  }

  /**
   * Places:
   *
   * - `grip`, `leftBrim`, `frontBrim`: finger pinches on the right, left and
   *   front of the brim, the visor or the cuff.
   * - `wear`: the crown's inside top, which rests on the head.
   * - `crownTop`: the top of the crown, where a hand is laid over it.
   * - `band`: the round opening the head enters.
   */
  export type Affordance =
    | "grip"
    | "wear"
    | "frontBrim"
    | "leftBrim"
    | "crownTop"
    | "band";

  /**
   * Brim diameter as width, crown diameter as depth and height in metres. Mass
   * is in kilograms. A cap adds its visor's length and a beanie its cuff's
   * height. A brimmed hat also has `headRound`, once round its crown, and `brim`,
   * how far the brim stands out of it, as makers measure a hat.
   */
  export type Dimension = WornPropDrawDimension;

  /** Source and identity shared by every style. */
  export interface IBase {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `wearable`. */
    id?: string;

    /** Crown height in metres. */
    height: number;

    /** Material thickness in metres. */
    thickness: number;

    /** Mass in kilograms. */
    mass: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A hat with a round brim. */
  export interface IBrimHat extends IBase {
    /** The hat's cut. */
    style: "brimHat";

    /**
     * `published` keeps brim, crown and height to the maker's own hats and
     * `specimen` takes a hat of any size, such as a child's or a wide sun hat.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";

    /**
     * Crown diameter in metres. A hat takes it or `headRound`, and the other one
     * follows. Without either the seed draws the maker's `headRound`.
     */
    depth?: number;

    /** Once round the crown in metres, in place of `depth`. */
    headRound?: number;

    /**
     * Brim diameter in metres. A hat takes it or `brim`, and the other one
     * follows. Without either the seed draws the maker's `brim`.
     */
    width?: number;

    /** How far the brim stands out of the crown in metres, in place of `width`. */
    brim?: number;

    /** What differs from `BUILD.brimHat`. */
    build?: Partial<IBrimBuild>;
  }

  /** A cap with a visor. */
  export interface ICap extends IBase {
    /** The hat's cut. */
    style: "baseballCap";

    /** Crown diameter in metres. */
    depth: number;

    /** How far the visor stands before the crown, in metres. */
    visorLength: number;

    /** What differs from `BUILD.baseballCap`. */
    build?: Partial<ICapBuild>;
  }

  /** A knitted beanie with a turned-up cuff. */
  export interface IBeanie extends IBase {
    /** The hat's cut. */
    style: "beanie";

    /** Crown diameter in metres. */
    depth: number;

    /** Cuff height in metres. */
    cuffHeight: number;

    /**
     * What was measured of one layer of the knit, its wales running from the rim to the
     * top. With it the whole beanie is limp and lies as it falls; without it, it keeps
     * its form.
     */
    knit?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from `BUILD.beanie`. */
    build?: Partial<IBeanieBuild>;
  }

  /** How each hat is cut beside its stated sizes. */
  export interface IBuild {
    brimHat: IBrimBuild;
    baseballCap: ICapBuild;
    beanie: IBeanieBuild;
  }

  /** The cut of a hat with a round brim. */
  export interface IBrimBuild {
    /** The top's diameter over the crown's; below 1 the crown narrows upward. */
    taper: number;

    /** How far fingers reach in over the brim, in metres. */
    pinch: number;
  }

  /** The cut of a cap. */
  export interface ICapBuild {
    /**
     * Height of the crown's straight side over the cap's. The visor is sewn along
     * it, and the dome closes above it.
     */
    side: number;

    /** How far the visor's middle stands above its ends, over its length. */
    arch: number;

    /**
     * The visor's edge from its middle to one end; the other half mirrors it. At
     * the middle it stands its whole length before the crown and its whole arch up.
     * Turns in steps of 15 degrees follow the flat sides of the crown; a wider
     * step cuts across the opening behind them.
     *
     * @minItems 1
     */
    outline: readonly IVisorStation[];

    /** Which of `outline` fingers pinch on either side, counted from 0. */
    pinch: number;

    /** The top on which a hand lies flat, over the crown's diameter. */
    palm: number;
  }

  /** One place on the visor's edge. */
  export interface IVisorStation {
    /** Angle round the crown from the front, in degrees. */
    turn: number;

    /** How far the edge stands before the crown, over the visor's length. */
    reach: number;

    /** Height of the visor there, over its arch. */
    rise: number;
  }

  /** The cut of a beanie. */
  export interface IBeanieBuild {
    /** Height of the pinches on the cuff, over the cuff's. */
    lip: number;

    /** The top on which a hand lies flat, over the crown's diameter. */
    palm: number;
  }

  /** The cut that a hat takes where its author states none. Authored. */
  export const BUILD: IBuild = HAT_BUILD;

  /** What has a color of its own: the whole `hat`. */
  export type Colored = "hat";

  /** The color of each style where the author states none. */
  export const COLORS: Readonly<Record<Style, Readonly<Record<Colored, string>>>> = HAT_COLORS;

  /** How a hat is made up. */
  export type Style = IParams["style"];

  /** Every style. Any other is reported with this list. */
  export const STYLES: readonly Style[] = HAT_STYLES;

  /** Spans in metres and mass in kilograms, with the style selecting them. */
  export type IParams = IBrimHat | ICap | IBeanie;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { style: STYLES } as const;

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WORN_PROP_DRAW_UNITS;

  /** The published sizes of a brimmed hat. The author states those of a cap and a beanie. */
  export const BANDS: Readonly<
    Record<"brimHat", Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = { brimHat: WORN_PROP_DRAW_BANDS.hat };

  /**
   * Reference specimen measurements for each hat style, for display and for
   * callers without a measured hat.
   */
  export const REFERENCE: Readonly<{
    brimHat: Readonly<
      Pick<IBrimHat, "headRound" | "brim" | "height" | "thickness" | "mass">
    >;
    baseballCap: Readonly<
      Pick<ICap, "depth" | "height" | "thickness" | "visorLength" | "mass">
    >;
    beanie: Readonly<
      Pick<IBeanie, "depth" | "height" | "thickness" | "cuffHeight" | "mass">
    >;
  }> = {
    brimHat: {
      headRound: 0.58,
      brim: 0.07,
      height: 0.11,
      thickness: 0.003,
      mass: 0.14,
    },
    baseballCap: {
      depth: 0.176,
      height: 0.11,
      thickness: 0.003,
      visorLength: 0.07,
      mass: 0.09,
    },
    beanie: {
      depth: 0.176,
      height: 0.19,
      thickness: 0.004,
      cuffHeight: 0.05,
      mass: 0.08,
    },
  };

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Shared part inputs for hats. */
  export interface IPartShared {
    readonly height?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly depth?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /** Part inputs for any hat style. */
  export type IPartParams =
    | (IPartShared & {
        readonly style?: "brimHat";
        readonly headRound?: PartMeasure;
        readonly brim?: PartMeasure;
        readonly width?: PartMeasure;
        readonly build?: Partial<IBrimBuild>;
      })
    | (IPartShared & {
        readonly style: "baseballCap";
        readonly visorLength?: PartMeasure;
        readonly build?: Partial<ICapBuild>;
      })
    | (IPartShared & {
        readonly style: "beanie";
        readonly cuffHeight?: PartMeasure;
        readonly knit?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
        readonly build?: Partial<IBeanieBuild>;
      });

  /** Declare a brimmed hat, baseball cap or knitted beanie standing on `y = 0`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHatPart(params, REFERENCE);
  }
}
