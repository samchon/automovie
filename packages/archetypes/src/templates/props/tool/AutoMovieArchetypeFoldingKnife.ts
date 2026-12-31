import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareFoldingKnifePart } from "../../../internal/templates/foldingKnife/declareFoldingKnifePart";

/** Declares a folding knife whose blade locks open. */
export namespace AutoMovieArchetypeFoldingKnife {
  /** The affordance ids. */
  export type Affordance = "blade" | "grip" | "stud" | "tip";

  /** The knife's sizes. */
  export type Dimension = keyof ISize | keyof IDetail;

  /** The parts that have a color of their own. */
  export type Colored = "blade" | "pivot" | "handle";

  /** The authored colors of a folding knife. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    blade: "#c9ccd0", pivot: "#c9ccd0", handle: "#3b3430",
  };

  /** The blade's outline toward its point. */
  export interface IShape {
    shoulder: number;
    spine: number;
    edge: number;
    tip: number;
    blunt: number;
    grind: number;
  }

  /** The estimated outline of a blade. */
  export const SHAPE: Readonly<IShape> = {
    shoulder: 0.63, spine: 0.55, edge: 0.75, tip: 0, blunt: 0.02, grind: 1 / 3,
  };

  /** The knife's size, metres and kilograms. */
  export interface ISize {
    blade: number;
    handle: number;
    width: number;
    thickness: number;
    bladeThickness: number;
    setback: number;
    stud: number;
    studRadius: number;
    mass: number;
  }

  /** Sizes that follow the others by an estimated share. */
  export interface IDetail {
    bladeWidth: number;
    slot: number;
    pinRadius: number;
    spacerHeight: number;
    edgeThickness: number;
    ricasso: number;
    pointLength: number;
    studStand: number;
  }

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    blade: "m", handle: "m", width: "m", thickness: "m", bladeThickness: "m", setback: "m",
    stud: "m", studRadius: "m", mass: "kg", bladeWidth: "m", slot: "m", pinRadius: "m",
    spacerHeight: "m", edgeThickness: "m", ricasso: "m", pointLength: "m", studStand: "m",
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, outline, scales and mass of a folding knife. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly shape?: Readonly<Partial<IShape>>;
    readonly scales?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a folding knife along `+Z` from its butt, the shut blade in the slot.
   *
   * @param params What differs from the estimated knife.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFoldingKnifePart(params, SHAPE, COLORS, UNITS);
  }
}
