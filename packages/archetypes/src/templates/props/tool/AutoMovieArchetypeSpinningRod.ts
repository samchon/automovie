import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareSpinningRodPart } from "../../../internal/templates/spinningRod/declareSpinningRodPart";

/** A fishing rod with a spinning reel that takes up its line. */
export namespace AutoMovieArchetypeSpinningRod {
  /** The affordance ids. */
  export type Affordance = "grip" | "tip" | "crank" | "crankGrip" | "rotor";

  /** The author's measured dimensions. */
  export type StatedDimension = "length" | "mass" | "retrieve" | "crank" | "gripDiameter";

  /** The build dimensions. */
  export type BuildDimension =
    | "gripLength" | "blankDiameter" | "tipDiameter" | "reelDrop" | "spool" | "spoolLength"
    | "handleReach" | "knobDiameter" | "knobLength" | "guide" | "guideWire" | "line"
    | "reelWidth" | "reelHeight" | "reelDepth" | "reelRise" | "reelRod" | "rotorWire";

  /** Every dimension. */
  export type Dimension = StatedDimension | BuildDimension | "maximumLength" | "reelTop" | "crankRoom";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", gripDiameter: "m", maximumLength: "m", mass: "kg", retrieve: "m", crank: "m",
    gripLength: "m", blankDiameter: "m", tipDiameter: "m", reelDrop: "m", spool: "m",
    spoolLength: "m", handleReach: "m", knobDiameter: "m", knobLength: "m", guide: "m",
    guideWire: "m", line: "m", reelWidth: "m", reelHeight: "m", reelDepth: "m",
    reelRise: "m", reelRod: "m", rotorWire: "m", reelTop: "m", crankRoom: "m",
  };

  /** What of the rod and its reel has a colour of its own. */
  export type Colored = "blank" | "grip" | "reel" | "spool" | "fittings" | "knob" | "guides" | "line";

  /** The authored colours of the rod and reel. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    blank: "#2c2f33", grip: "#b08a5a", reel: "#7d8288", spool: "#d9dde0",
    fittings: "#4a4e53", knob: "#1d1f22", guides: "#aeb4b9", line: "#cfe3ea",
  };

  /** The measured dimensions and optional build overrides. */
  export interface IParams extends Record<StatedDimension, number> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    maximumLength?: number;
    bow?: number;
    guides?: number;
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Reference specimen measurements. */
  export const REFERENCE: Readonly<Pick<IParams, StatedDimension | "maximumLength">> = {
    length: 2.1, maximumLength: 2.4, mass: 0.4, gripDiameter: 0.025, retrieve: 0.75, crank: 0.05,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, gearing, bend, handle and mass of a spinning rod. */
  export interface IPartParams extends Readonly<Partial<Record<"length" | "gripDiameter" | "crank" | Exclude<BuildDimension, "spool">, PartMeasure>>> {
    readonly spool?: PartMeasure;
    readonly retrieve?: PartMeasure;
    readonly bow?: PartMeasure;
    readonly guides?: number;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a spinning rod standing on its butt with its reel toward `-Z`.
   *
   * @param params What differs from the reference rod.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSpinningRodPart(params, REFERENCE, COLORS, UNITS);
  }
}
