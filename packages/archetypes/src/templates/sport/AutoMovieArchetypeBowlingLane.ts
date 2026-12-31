import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBowlingLanePart } from "../../internal/templates/bowling-lane/declareBowlingLanePart";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** A ten-pin bowling lane with its approach, gutters and pin spots. */
export namespace AutoMovieArchetypeBowlingLane {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The free sizes of the lane, metres unless stated. */
  export type Shape =
    | "spacing" | "headpin" | "pit" | "approach" | "foulLine" | "gutter"
    | "gutterDrop" | "slab" | "spot" | "inlay";

  /** The dimensions, including width and mass. */
  export type Dimension = Shape | "width" | "mass";

  /** One pin spot id. */
  export type Pin =
    | "pin1" | "pin2" | "pin3" | "pin4" | "pin5"
    | "pin6" | "pin7" | "pin8" | "pin9" | "pin10";

  /** The colored parts. */
  export type Colored = "approach" | "foulLine" | "lane" | "gutters" | "pins";

  /** Pin spot ids numbered by row from left to right as seen by the bowler. */
  export const PINS: readonly Pin[] = [
    "pin1", "pin2", "pin3", "pin4", "pin5",
    "pin6", "pin7", "pin8", "pin9", "pin10",
  ];

  /** Each bowling lane dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", spacing: "m", headpin: "m", pit: "m", approach: "m", foulLine: "m",
    gutter: "m", gutterDrop: "m", slab: "m", spot: "m", inlay: "m", mass: "kg",
  };

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    spacing: 12 * INCH,
    headpin: 720 * INCH,
    pit: 34.1875 * INCH,
    approach: 180 * INCH,
    foulLine: INCH,
    gutter: 9.25 * INCH,
    gutterDrop: 0.11,
    slab: 0.12,
    spot: 1.125 * INCH,
    inlay: 0.0005,
    mass: 1000,
  } as const;

  /** Default colors by part. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    approach: "#b68b52",
    foulLine: "#24201e",
    lane: "#d8ad67",
    gutters: "#51555b",
    pins: "#7a5d39",
  };

  /** A bowling lane as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, Measure>>> {
    readonly massKg?: Measure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a ten-pin bowling lane with the foul line at z = 0 and ten pin spots. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBowlingLanePart(params);
  }
}
