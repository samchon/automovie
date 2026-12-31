import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { CYCLING_HELMET_COLORS } from "../../internal/templates/props-equipment/legacy/wearable-geometry/CYCLING_HELMET_COLORS";
import { WORN_PROP_DRAW_UNITS } from "../../internal/templates/props-equipment/legacy/wearable-geometry/WORN_PROP_DRAW_UNITS";
import type { WornPropDrawDimension } from "../../internal/templates/props-equipment/legacy/wearable-geometry/WornPropDrawDimension";

import { declareCyclingHelmetPart } from "../../internal/templates/props-equipment/legacy/wearable-geometry/declareCyclingHelmetPart";


export namespace AutoMovieArchetypeCyclingHelmet {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
  }
/** Side `grip` and `supportGrip`, and the downward crown `wear` socket. */
  export type Affordance = "grip" | "supportGrip" | "wear";

  /**
   * Shell width along X, front-to-back depth along Z and height along Y in
   * metres. Mass is in kilograms.
   */
  export type Dimension = WornPropDrawDimension;

  /** The part that has a color of its own: the shell. */
  export type Colored = "shell";

  /** The authored colors of a cycling helmet whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CYCLING_HELMET_COLORS;

  /** Spans in metres, mass in kilograms and any grip share relative to height. */
  export interface IParams extends IDetailOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    width: number;
    height: number;
    depth: number;
    mass: number;
    thickness: number;
    holdShare: number;
    /** Height of the ring where the wall turns inward; 0.55 of `height`. */
    browHeight?: number;
    /** Height of the cap's underside; one `thickness` below the top. */
    domeHeight?: number;
    /** Outline of the brow's ring over the rim's; 0.86 when omitted. */
    browShare?: number;
    /** Outline of the dome's ring over the rim's; 0.55 when omitted. */
    domeShare?: number;
    /** Outline of the flat top over the rim's; 0.12 when omitted. */
    topShare?: number;
  }

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WORN_PROP_DRAW_UNITS;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured cycling helmet.
   */
  export const REFERENCE: Readonly<
    Pick<
      IParams,
      "width" | "height" | "depth" | "mass" | "thickness" | "holdShare"
    >
  > = {
    width: 0.21,
    height: 0.15,
    depth: 0.27,
    mass: 0.26,
    thickness: 0.02,
    holdShare: 0.6,
  };

  /** A size of a part in metres or ratio, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a cycling helmet is made of as a part. */
  export interface IPartParams {
    readonly width?: PartMeasure;
    readonly height?: PartMeasure;
    readonly depth?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly holdShare?: PartMeasure;
    readonly browHeight?: PartMeasure;
    readonly domeHeight?: PartMeasure;
    readonly browShare?: PartMeasure;
    readonly domeShare?: PartMeasure;
    readonly topShare?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /** Declare a cycling helmet standing on its rim at `y = 0` with side grips and `wear`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCyclingHelmetPart(params, REFERENCE);
  }
}
