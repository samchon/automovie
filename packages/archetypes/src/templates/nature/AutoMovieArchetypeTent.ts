import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { TENT_BANDS } from "../../internal/templates/tent/TENT_BANDS";
import { declareTentPart } from "../../internal/templates/tent/declareTentPart";

/** Declares a ridge tent of cloth that a person walks into. */
export namespace AutoMovieArchetypeTent {
  /** The kinds: `reliefFamily`, UNHCR's relief family tent. */
  export type Kind = "reliefFamily";

  /** Every kind. */
  export const KINDS: readonly Kind[] = ["reliefFamily"];

  /** The affordance ids: outer doors, inner doors, hinged flaps, edges and seams. */
  export type Affordance =
    | "frontDoor"
    | "backDoor"
    | "frontInnerDoor"
    | "backInnerDoor"
    | Flap
    | `${Flap}Edge`
    | `${Flap}Seam`;

  /** The flaps of the outer doors, by the tent's own left and right. */
  export type Flap = `${"front" | "back"}${"Left" | "Right"}Flap`;

  /** The free tent sizes, metres unless stated (`mass` in kg). */
  export type Size =
    | "width"
    | "ridge"
    | "centre"
    | "wall"
    | "base"
    | "endWidth"
    | "door"
    | "doorWidth"
    | "cabinWidth"
    | "cabinLength"
    | "cabinCentre"
    | "cabinWall"
    | "innerWidth"
    | "innerHeight"
    | "canvas"
    | "mass";

  /** The tent dimensions including derived roof and pole metrics. */
  export type Dimension = Size | "roofRun" | "roofRise" | "roofPitch" | "poleRadius" | "poleDrop";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m",
    ridge: "m",
    centre: "m",
    wall: "m",
    base: "m",
    endWidth: "m",
    door: "m",
    doorWidth: "m",
    cabinWidth: "m",
    cabinLength: "m",
    cabinCentre: "m",
    cabinWall: "m",
    innerWidth: "m",
    innerHeight: "m",
    canvas: "m",
    mass: "kg",
    roofRun: "m",
    roofRise: "m",
    roofPitch: "degrees",
    poleRadius: "m",
    poleDrop: "m",
  };

  /** Where a tent's sizes come from. */
  export type Source = "published" | "specimen";

  /** A driven peg, metres. */
  export interface IPeg {
    readonly radius: number;
    /** What it shows over the ground, where its line is tied. */
    readonly stands: number;
  }

  /** What holds a tent up and out. */
  export interface IBuild {
    readonly pole: number;
    readonly line: number;
    readonly reach: number;
    readonly peg: IPeg;
  }

  /** The build of a tent whose author states none. */
  export const BUILD: Readonly<IBuild> = {
    pole: 0.02,
    line: 0.003,
    reach: 1,
    peg: { radius: 0.005, stands: 0.15 },
  };

  /** The parts that have a color of their own. */
  export type Colored = "outer" | "inner" | "groundsheet" | "poles" | "lines" | "pegs";

  /** The authored colors of a tent. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    outer: "#c9c2a8",
    inner: "#e6e1d2",
    groundsheet: "#6d7468",
    poles: "#9aa0a4",
    lines: "#d9d5c6",
    pegs: "#9aa0a4",
  };

  /** The band of each size that UNHCR's drawing states, by kind. */
  export const BANDS: Readonly<
    Record<
      Kind,
      Readonly<Record<Exclude<Size, "canvas">, IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>>>
    >
  > = TENT_BANDS;

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The sizes of a tent that is one part, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Size, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    /** What holds the tent up and out, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;
    /** Kilograms; the middle of its band when absent. */
    readonly massKg?: PartMeasure;
    /** Material of the outer and the inner tent. */
    readonly material?: string;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a ridge tent standing on its `base` with vestibules, inner cabin,
   * poles, guy lines, pegs, dual-detail hip roof ends and four hinged door flaps.
   *
   * @param params The kind, the build and the sizes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTentPart(params, BUILD, COLORS, BANDS);
  }
}
