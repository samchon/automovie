import type {
  IAutoMovieModelBand,
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareTissueBoxPart } from "../../../internal/templates/tissueBox/declareTissueBoxPart";

/** Declares a tissue dispenser box with a slot and a protruding tissue. */
export namespace AutoMovieArchetypeTissueBox {
  /** The two kinds of carton. */
  export type Kind = "rectangular" | "cube";

  /** The affordance ids. */
  export type Affordance =
    | "rest"
    | "leftGrip"
    | "rightGrip"
    | "mouth"
    | "pullTip"
    | "tissuePull"
    | "tissueRoot";

  /** The measurements both kinds have, metres except `mass` in kilograms. */
  export type SharedDimension =
    | "height"
    | "wallThickness"
    | "slotLength"
    | "slotWidth"
    | "tipHeight"
    | "tipThickness"
    | "mass";

  /** Every measurement. */
  export type Dimension =
    | SharedDimension
    | "length"
    | "width"
    | "side"
    | Lesser;

  /** The sizes an author may leave to a share of the greater ones, metres. */
  export type Lesser =
    | "stackHeight"
    | "stackGap"
    | "gatherWidth"
    | "fanWidth"
    | "fanHeight"
    | "tipWidth"
    | "fanSway"
    | "tipSway";

  /** What of the box has a colour of its own. */
  export type Colored = "carton" | "tissue";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    carton: "#7fa7c9",
    tissue: "#f6f4f0",
  };

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m",
    width: "m",
    side: "m",
    height: "m",
    wallThickness: "m",
    slotLength: "m",
    slotWidth: "m",
    tipHeight: "m",
    tipThickness: "m",
    stackHeight: "m",
    stackGap: "m",
    gatherWidth: "m",
    fanWidth: "m",
    fanHeight: "m",
    tipWidth: "m",
    fanSway: "m",
    tipSway: "m",
    mass: "kg",
  };

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    rectangular: {},
    cube: {},
  };

  /** One carton of each kind for a hundred tissues. */
  export const REFERENCE: Readonly<{
    rectangular: Readonly<Record<SharedDimension | "length" | "width", number>>;
    cube: Readonly<Record<SharedDimension | "side", number>>;
  }> = {
    rectangular: {
      length: 0.225,
      width: 0.115,
      height: 0.052,
      wallThickness: 0.002,
      slotLength: 0.13,
      slotWidth: 0.025,
      tipHeight: 0.04,
      tipThickness: 0.001,
      mass: 0.16258,
    },
    cube: {
      side: 0.111,
      height: 0.124,
      wallThickness: 0.002,
      slotLength: 0.06,
      slotWidth: 0.03,
      tipHeight: 0.04,
      tipThickness: 0.001,
      mass: 0.16158,
    },
  };

  /** Source position and optional scene ID of any kind. */
  export interface IShared
    extends Record<SharedDimension, number>, Partial<Record<Lesser, number>> {
    location?: import("@automovie/interface").IAutoMovieCompilerLocation;
    id?: string;
    colors?: Readonly<Partial<Record<Colored, string>>>;
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** A rectangular carton's parameters. */
  export interface IRectangularParams extends IShared {
    kind: "rectangular";
    length: number;
    width: number;
  }

  /** A cube carton's parameters. */
  export interface ICubeParams extends IShared {
    kind: "cube";
    side: number;
  }

  /** Either kind's parameters. */
  export type IParams = IRectangularParams | ICubeParams;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: ["rectangular", "cube"] as const } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The sizes, colors and mass that either kind of part has. */
  export interface ISharedPartParams
    extends Readonly<Partial<Record<Exclude<SharedDimension, "mass"> | Lesser, PartMeasure>>> {
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /** A long box as a part. */
  export interface IRectangularPartParams extends ISharedPartParams {
    readonly kind?: "rectangular";
    readonly length?: PartMeasure;
    readonly width?: PartMeasure;
  }

  /** A cube as a part. */
  export interface ICubePartParams extends ISharedPartParams {
    readonly kind: "cube";
    readonly side?: PartMeasure;
  }

  /** What either kind is made of as a part. */
  export type IPartParams = IRectangularPartParams | ICubePartParams;

  /**
   * Declare a tissue box on the origin, its long side along `X`.
   *
   * @param params The kind and what differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTissueBoxPart(params, REFERENCE, COLORS, UNITS);
  }
}
