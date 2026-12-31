import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBowlingLanePart } from "../../internal/templates/bowling-lane/declareBowlingLanePart";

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
