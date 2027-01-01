import { SCENIC_BASKET_KINDS } from "../../internal/templates/scenic-basket/container-parts/SCENIC_BASKET_KINDS";
import { SCENIC_BASKET_PART_REFERENCE } from "../../internal/templates/scenic-basket/container-parts/SCENIC_BASKET_PART_REFERENCE";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import type { IScenicContainerInputs } from "../../internal/templates/scenic-basket/container-geometry/IScenicContainerInputs";
import { SCENIC_BASKET_BUILDS } from "../../internal/templates/scenic-basket/container-geometry/SCENIC_BASKET_BUILDS";
import { SCENIC_BASKET_COLORS } from "../../internal/templates/scenic-basket/container-geometry/SCENIC_BASKET_COLORS";
import { declareScenicBasketPart } from "../../internal/templates/scenic-basket/container-parts/declareScenicBasketPart";
import type { IDetailOptions } from "../../internal/templates/scenic-basket/IDetailOptions";

/** Constructs a lidded coil basket or an open, flared fish basket. */
export namespace AutoMovieArchetypeScenicBasket {
  

  /** Selects a `coilBasket` with a lid or an open `woodenFishBasket`. */
  export type Kind = "coilBasket" | "woodenFishBasket";

  /** Exterior X width, Z depth and Y height in metres, and mass in kilograms. */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /**
   * The inner floor `inside` of either basket. A coil basket adds `top` on its
   * lid, `lidGrip`, where two hands take the lid's rim, and the joint `lid`, which raises it.
   *
   * In pieces the open basket has `edge`, its mouth, and the lid `seat`, the edge that
   * lies on it. The lid is on when the two coincide.
   */
  export type Affordance = "inside" | "top" | "lidGrip" | "lid" | "edge" | "seat";

  /**
   * What of a coil basket is declared: the `whole`, whose lid only lifts along its
   * axis, or as two things the `open` basket and its `lid`, which a hand lays aside.
   */
  export type Piece = "whole" | "open" | "lid";

  /** How a coil basket is made; shares are of its outside sizes. */
  export interface ICoilBuild {
    /** Heights of the tapered foot and lid; the body takes the rest. */
    foot: number;
    lid: number;

    /** Width and depth of the foot's bottom and of the lid's top. */
    footWidth: number;
    lidWidth: number;

    /** The wall's thickness as a share of the distance to the axis. */
    wall: number;

    /** Thickness of the bottom as a share of the foot's height. */
    floor: number;

    /** Thickness of the lid's top as a share of the lid's height. */
    roof: number;

    /** Coils laid on one another between foot and lid. */
    coils: number;

    /** The groove between two coils, as {@link wall} is stated and less than it. */
    groove: number;

    /** How deep the lid's lip hangs into the mouth, as a share of the height. */
    lip: number;

    /** The slack of the lip in the mouth as a share of the mouth. */
    slack: number;

    /** How high the lid lifts, as a share of the height and more than the lip. */
    lift: number;
  }

  /** How a fish basket is made; shares are of its outside sizes. */
  export interface IFishBuild {
    /**
     * How many flat panels the wall has round the floor.
     *
     * @type uint32
     * @minimum 3
     */
    panels: number;

    /** Width and depth of the floor. */
    floorWidth: number;

    /** The wall's thickness as a share of the distance to the axis. */
    wall: number;

    /** The floor's thickness as a share of the height. */
    floor: number;
  }

  /** The build of each kind. */
  export interface IBuilds {
    coilBasket: ICoilBuild;
    woodenFishBasket: IFishBuild;
  }

  /** The builds of baskets whose author states none; the sizes are estimates. */
  export const BUILDS: Readonly<IBuilds> = SCENIC_BASKET_BUILDS;

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** The `foot` with the lid's lip, the coils of the `body`, and the `lid`. */
    coilBasket: { foot: string; body: string; lid: string };

    /** The `floor`, and those the wall's `panels` take in turn. */
    woodenFishBasket: { floor: string; panels: readonly [string, ...string[]] };
  }

  /** The colors where the author states none. */
  export const COLORS: Readonly<IColors> = SCENIC_BASKET_COLORS;

  /** The basket by its kind. */
  export type IParams = IDetailOptions & (ICoilBasket | IFishBasket);

  /** Sizes and mass of a coil basket, all of them needed, and its build. */
  export interface ICoilBasket extends IScenicContainerInputs {
    kind: "coilBasket";

    /**
     * The piece that is declared. The sizes are those of the whole basket for each, and
     * the mass is the piece's own.
     *
     * @default "whole"
     */
    piece?: Piece;

    /** What the basket is made to, over {@link BUILDS}. */
    build?: Partial<ICoilBuild>;

    /** What differs from {@link COLORS}. */
    colors?: Readonly<Partial<IColors["coilBasket"]>>;
  }

  /** Sizes and mass of a fish basket, all of them needed, and its build. */
  export interface IFishBasket extends IScenicContainerInputs {
    kind: "woodenFishBasket";

    /** What the basket is made to, over {@link BUILDS}. */
    build?: Partial<IFishBuild>;

    /** What differs from {@link COLORS}. */
    colors?: Readonly<Partial<IColors["woodenFishBasket"]>>;
  }

  /** The two basket shapes in coil then fish order. */
  export const KINDS: readonly Kind[] = SCENIC_BASKET_KINDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /**
   * Reference basket specimen for callers without measured dimensions: 0.5 by
   * 0.4 by 0.3 m exterior and 1 kg mass. Pass all four dimensions explicitly to
   * `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    width: 0.5,
    height: 0.4,
    depth: 0.3,
    mass: 1,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Sizes of a round basket where the author of a {@link part} states none, metres and
   * kilograms. The diameter lies between the width and the depth of {@link REFERENCE}.
   */
  export const PART_REFERENCE = SCENIC_BASKET_PART_REFERENCE;

  /** Kind, piece, sizes, build, colors and mass of a coil basket part. */
  export interface ICoilPartParams {
    /** The kind; a coil basket when absent. */
    readonly kind?: "coilBasket";

    /** The piece of a coil basket, `whole` when absent. The sizes are those of the whole one. */
    readonly piece?: Piece;

    /** Outer diameter at the mouth, metres. */
    readonly diameter?: PartMeasure;

    /** Outer width along X when elliptical, metres; falls back to `diameter`. */
    readonly width?: PartMeasure;

    /** Outer depth along Z when elliptical, metres; falls back to `diameter`. */
    readonly depth?: PartMeasure;

    /** Height of the whole basket with its lid, metres. */
    readonly height?: PartMeasure;

    /** What the coil basket is made to, over {@link BUILDS}.coilBasket. */
    readonly build?: Partial<ICoilBuild>;

    /** What differs from {@link COLORS}.coilBasket. */
    readonly colors?: Readonly<Partial<IColors["coilBasket"]>>;

    /**
     * Mass of the piece, kilograms. Absent, the basket of the default sizes has the mass of
     * {@link PART_REFERENCE} and any other one weighs by its walls.
     */
    readonly kg?: number;
  }

  /** Kind, sizes, build, colors and mass of a fish basket part. */
  export interface IFishPartParams {
    /** Selects the flared willow fish basket. */
    readonly kind: "woodenFishBasket";

    /** Outer diameter at the mouth, metres. */
    readonly diameter?: PartMeasure;

    /** Outer width along X when elliptical, metres; falls back to `diameter`. */
    readonly width?: PartMeasure;

    /** Outer depth along Z when elliptical, metres; falls back to `diameter`. */
    readonly depth?: PartMeasure;

    /** Height of the basket, metres. */
    readonly height?: PartMeasure;

    /** What the fish basket is made to, over {@link BUILDS}.woodenFishBasket. */
    readonly build?: Partial<IFishBuild>;

    /** What differs from {@link COLORS}.woodenFishBasket. */
    readonly colors?: Readonly<Partial<IColors["woodenFishBasket"]>>;

    /**
     * Mass of the basket, kilograms. Absent, the basket of the default sizes has the mass of
     * {@link PART_REFERENCE} and any other one weighs by its walls.
     */
    readonly kg?: number;
  }

  /** Kind, piece, sizes, build, colors and mass of a basket. */
  export type IPartParams = ICoilPartParams | IFishPartParams;

  /**
   * Declare a round basket standing on the origin.
   *
   * Every basket has `rest`, `inside`, `mouth`, `edge`, `leftGrip` and `rightGrip`. A whole coil
   * basket adds the control `lid`, which lifts its lid, with `top` and `lidGrip` on it. The
   * `lid` alone has `rest`, `top`, `lidGrip` and `seat`, which comes to the `edge` of the `open`
   * basket.
   *
   * @param params What differs from the default basket.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareScenicBasketPart(params);
  }
}
