import { FEEDING_BOTTLE_REFERENCE } from "../../internal/templates/feeding-bottle/container-parts/FEEDING_BOTTLE_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { FEEDING_BOTTLE_BUILD } from "../../internal/templates/feeding-bottle/container-geometry/FEEDING_BOTTLE_BUILD";
import { FEEDING_BOTTLE_COLORS } from "../../internal/templates/feeding-bottle/container-geometry/FEEDING_BOTTLE_COLORS";
import { FEEDING_BOTTLE_UNITS } from "../../internal/templates/feeding-bottle/container-geometry/FEEDING_BOTTLE_UNITS";
import { declareFeedingBottlePart } from "../../internal/templates/feeding-bottle/container-parts/declareFeedingBottlePart";
import type { IObjectPart } from "../../internal/templates/feeding-bottle/object-parts/IObjectPart";
import type { IDetailOptions } from "../../internal/templates/feeding-bottle/IDetailOptions";

/** An infant's bottle with a teat. */
export namespace AutoMovieArchetypeFeedingBottle {
  

  /**
   * The affordance ids. The bottle stands on its base's centre with the teat up
   * `+Y`:
   *
   * - `grip`: the barrel, the bottle's `height` less the teat length, a handle one hand
   *   holds in a power grip across its diameter. Its frame sits on the axis halfway
   *   up the barrel, with `+X` up the bottle and `+Y` toward `-Z`; any turn
   *   about it is the same grasp.
   * - `teat`: the teat's tip at the bottle's `height`, an unrotated socket with
   *   `+Y` up that goes to an infant's mouth.
   */
  export type Affordance = "grip" | "teat";

  /**
   * Overall spans and exposed teat spans in metres; loaded mass, and in it the
   * teat's and the milk's, in kilograms.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "teatLength"
    | "teatDiameter"
    | "mass"
    | "teatMass"
    | "milkMass";

  /** How a bottle is made. */
  export interface IBuild {
    /** Thickness of the barrel's wall, bottom and shoulder, metres. */
    wall: number;

    /** The barrel's opening as a share of the teat's width. */
    neck: number;

    /** The teat, by shares of its own length and width. */
    teat: ITeat;

    /** How opaque the barrel is, 0 to 1. */
    barrelOpacity: number;
  }

  /** The hollow teat. */
  export interface ITeat {
    /** Height of its straight foot, of its length. */
    flange: number;

    /** Width at its tip. */
    tip: number;

    /** Width of its bore. */
    bore: number;

    /** Width of the hole at its tip. */
    hole: number;
  }

  /**
   * What stands in the bottle. It is seen level however the bottle tilts, and the
   * channel `filling` takes from it as a share of the hollow: minus `level` is drunk
   * up. Its weight goes with it, so the model's own mass is that of the empty bottle.
   */
  export interface IMilk {
    /** Its mass, kilograms, which is part of the bottle's. */
    mass: number;

    /** How much of the hollow's height it fills, from zero to one. At zero the bottle is empty. */
    level: number;
  }

  /** The build of a bottle whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = FEEDING_BOTTLE_BUILD;

  /** What has a color of its own: the `barrel`, the `milk` and the `teat`. */
  export type Colored = "barrel" | "milk" | "teat";

  /** The colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = FEEDING_BOTTLE_COLORS;

  /** Scene identity, fixed dimensions, milk and build. */
  export interface IParams extends IDetailOptions, Record<
    Exclude<Dimension, "milkMass">,
    number
  > {
    location?: IAutoMovieCompilerLocation;
    /** Scene subject id. */
    id?: string;

    /** The milk in it. Absent, the bottle looks empty and the barrel weighs it. */
    milk?: IMilk;

    /** What the bottle is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FEEDING_BOTTLE_UNITS;

  /**
   * Reference feeding bottle specimen for callers without a measured bottle:
   * 180 mm height, 60 mm barrel diameter, 30 by 16 mm teat, 0.22 kg overall
   * mass and 0.012 kg teat mass. Pass all six dimensions explicitly to
   * `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<
    Record<Exclude<Dimension, "milkMass">, number>
  > = FEEDING_BOTTLE_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, matter and mass of a feeding bottle. Absent sizes are those of {@link REFERENCE}. */
  export interface IPartParams {
    /** Height with the teat, metres. */
    readonly height?: PartMeasure;

    /** Diameter of the barrel, metres. */
    readonly diameter?: PartMeasure;

    /** Length and diameter of the teat, metres. */
    readonly teatLength?: PartMeasure;
    readonly teatDiameter?: PartMeasure;

    /** Mass of the teat, kilograms, which is part of the bottle's. */
    readonly teatMass?: PartMeasure;

    /** Matter of the barrel; plastic when absent. */
    readonly matter?: IObjectPart.Matter;

    /** The milk inside the bottle. Absent, the bottle is empty. */
    readonly milk?: IMilk;

    /** What the bottle is made to, over {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * Mass of the bottle with what it holds, kilograms. Absent, the default bottle has the
     * mass of {@link REFERENCE} and any other one is empty and weighs by its walls.
     */
    readonly kg?: number;
  }

  /**
   * Declare a feeding bottle standing on the origin, its teat up `+Y`.
   *
   * It has `rest`, `inside`, and the `grip` and `teat` of {@link Affordance}.
   *
   * @param params What differs from the default bottle.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFeedingBottlePart(params);
  }
}
