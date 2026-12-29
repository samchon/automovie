import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import type { IMountedPart } from "../internal/templates/IMountedPart";
import { declareRunner } from "../internal/templates/declareRunner";

/** A body carried by replaceable running gear. */
export namespace AutoMovieArchetypeRunner {
  export interface IInput extends Pick<IAutoMoviePartAssembly, "ports" | "controls" | "sites" | "bands" | "totalKg"> {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    /** Map each mount to its carrier port, or key several ports for one repeated unit. */
    readonly gear: Readonly<Record<string, IMountedPart | undefined>>;
  }

  /** Assemble the gear and publish its contacts. Map a filling's names through its use slot. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareRunner(input);
  }
}
