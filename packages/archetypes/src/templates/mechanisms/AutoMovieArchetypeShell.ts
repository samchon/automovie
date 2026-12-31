import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";
import { declareShellPart } from "../../internal/templates/declareShellPart";

/** Walls and detachable covers on a spine, with optional seams between their boundaries. */
export namespace AutoMovieArchetypeShell {
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly panels: Readonly<Record<string, IAutoMovieArchetypeMounted>>;
    readonly seams?: IAutoMoviePartAssembly["seams"];
    readonly publish?: Pick<IAutoMoviePartAssembly, "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig" | "draw" | "ground">;
  }

  /**
   * Mount the selected panels and join their drawn boundaries at the stated seams.
   *
   * Use a panel choice to omit a cover at assembly. For pickup or release during
   * playback, publish its socket and attach a separate cover in the scene.
   */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareShellPart(input);
  }
}
