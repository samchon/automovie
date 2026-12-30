import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import type { IMountedPart } from "../internal/templates/IMountedPart";
import { declareRotorPart } from "../internal/templates/declareRotorPart";

/** One revolving hub with fixed members carried on its own ports. */
export namespace AutoMovieArchetypeRotor {
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly hub: Omit<IMountedPart, "joint">;
    /** Local occurrence that carries the members. Defaults to "hub". */
    readonly hubName?: string;
    readonly members: Readonly<Record<string, Omit<IMountedPart, "joint" | "at"> & { readonly socket: string }>>;
    readonly publish?: Pick<IAutoMoviePartAssembly, "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig">;
  }

  /** One revolving hub with fixed members carried on its own ports. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareRotorPart(input);
  }
}
