import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import type { IMountedPart } from "../internal/templates/IMountedPart";
import { declareShellPart } from "../internal/templates/declareShellPart";

/** Walls and detachable covers on a spine, with optional seams between their boundaries. */
export namespace AutoMovieArchetypeShell {
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly panels: Readonly<Record<string, IMountedPart>>;
    readonly seams?: IAutoMoviePartAssembly["seams"];
    readonly publish?: Pick<IAutoMoviePartAssembly, "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig">;
  }

  /** Walls and detachable covers on a spine, with optional seams between their boundaries. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareShellPart(input);
  }
}
