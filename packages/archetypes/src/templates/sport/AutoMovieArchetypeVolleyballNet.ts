import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareVolleyballNetPart } from "../../internal/templates/volleyball-net/declareVolleyballNetPart";

/** A volleyball net between two posts at the height of its class, with its antennae. */
export namespace AutoMovieArchetypeVolleyballNet {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The net's free sizes, metres unless stated. */
  export type Dimension = "board" | "height" | "mass" | "offset" | "post" | "width";

  /** The class whose top the net has. */
  export type Net = "men" | "women";

  /** The size of the net's own build. */
  export interface IBuild {
    readonly side: number;
    readonly antenna: number;
    readonly band: number;
    readonly pitch: number;
    readonly twine: number;
  }

  /** A volleyball net as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, Measure>>> {
    readonly net?: Net;
    readonly massKg?: Measure;
    readonly postDiameter?: Measure;
    readonly meshDepth?: Measure;
    readonly antennaRadius?: Measure;
    readonly build?: Partial<IBuild>;
    readonly hemEdges?: boolean;
    readonly colors?: Readonly<Partial<Record<"post" | "net" | "band" | "antenna", string>>>;
  }

  /** Declare a regulation volleyball net as one part spanning X at its class height. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareVolleyballNetPart(params);
  }
}
