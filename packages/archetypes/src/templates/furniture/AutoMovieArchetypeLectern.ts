import { LECTERN_REFERENCE } from "../../internal/templates/lectern/LECTERN_REFERENCE";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareLecternPart } from "../../internal/templates/lectern/declareLecternPart";

/** A wooden floor lectern with a sloped reading surface. */
export namespace AutoMovieArchetypeLectern {
  export type Affordance = "top" | "face";
  export type Dimension = "width" | "depth" | "height" | "slope" | "slab" | "panel" | "pitch" | "rise" | "run" | "seat" | "mass";
  export type Colored = "cabinet" | "surface";
  export interface IPartParams {
    readonly width?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly depth?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly height?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly slope?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly slab?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly panel?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly mass?: number;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export const COLORS: Readonly<Record<Colored, string>> = { cabinet: "#6b4a2f", surface: "#7d5a3c" };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", depth: "m", height: "m", slope: "degrees", slab: "m", panel: "m",
    pitch: "degrees", rise: "m", run: "m", seat: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = LECTERN_REFERENCE;

  /** Declare a lectern as a part whose sites and ports carry the names of {@link Affordance}. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLecternPart(params);
  }
}
