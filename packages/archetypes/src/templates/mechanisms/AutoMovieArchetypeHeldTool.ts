import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartRef, IAutoMoviePartUse } from "@automovie/interface";

import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";
import { declareHeldTool } from "../../internal/templates/declareHeldTool";

/** A tool held by its grips and used at one or more working ends. */
export namespace AutoMovieArchetypeHeldTool {
  export interface IInput extends Pick<IAutoMoviePartAssembly, "ports" | "controls" | "totalKg" | "rig" | "draw" | "ground"> {
    readonly base: string;
    readonly handle: IAutoMoviePart | IAutoMoviePartUse;
    readonly fittings: Readonly<Record<string, IAutoMovieArchetypeMounted | undefined>>;
    /** Each key names a site on its own link, usually a grip along +X. */
    readonly grips: Readonly<Record<string, IAutoMoviePartRef>>;
    /** Each end takes the frame of its site, such as an edge on a moving blade. */
    readonly ends: Readonly<Record<string, IAutoMoviePartRef>>;
  }

  /** Join the tool and publish each grip and end at the site of the indicated link. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareHeldTool(input);
  }
}
