import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";
import { declareFramePart } from "../../internal/templates/declareFramePart";

/** Stationary members on the ports of a load-bearing frame. */
export namespace AutoMovieArchetypeFrame {
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly members: Readonly<Record<string, IAutoMovieArchetypeMounted.IFixed>>;
    readonly publish?: IAutoMovieArchetypeMounted.Publish;
  }

  /** Stationary members on the ports of a load-bearing frame. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareFramePart(input);
  }
}
