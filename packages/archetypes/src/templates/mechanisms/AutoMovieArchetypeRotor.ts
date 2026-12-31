import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";
import type { IRotorMember } from "./IRotorMember";
import { declareRotorPart } from "../../internal/templates/declareRotorPart";

/** One endless revolving hub with mounted members carried on its own ports. */
export namespace AutoMovieArchetypeRotor {
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly hub: IAutoMovieArchetypeMounted.IFixed;
    /** Local occurrence that carries the members. Defaults to "hub". */
    readonly hubName?: string;
    readonly members: Readonly<Record<string, IRotorMember>>;
    readonly publish?: IAutoMovieArchetypeMounted.Publish;
  }

  /** One endless revolving hub with mounted members carried on its own ports. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareRotorPart(input);
  }
}
