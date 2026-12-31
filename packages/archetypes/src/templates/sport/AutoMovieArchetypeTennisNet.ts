import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareTennisNetPart } from "../../internal/templates/tennis-net/declareTennisNetPart";

/** A tennis net between two posts, taped, with its centre strap. */
export namespace AutoMovieArchetypeTennisNet {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The net's free sizes, metres unless stated. */
  export type Dimension = "bar" | "height" | "mass" | "offset" | "post" | "width";

  /** The size of the net's own build. */
  export interface IBuild {
    readonly cord: number;
    readonly strap: number;
    readonly above: number;
    readonly tape: number;
    readonly pitch: number;
    readonly twine: number;
    readonly panel: number;
  }

  /** A tennis net as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, Measure>>> {
    readonly massKg?: Measure;
    readonly build?: Partial<IBuild>;
    readonly hemEdges?: boolean;
    readonly colors?: Readonly<Partial<Record<"post" | "tape" | "net", string>>>;
  }

  /** Declare a regulation tennis net as one part spanning the XY plane. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTennisNetPart(params);
  }
}
