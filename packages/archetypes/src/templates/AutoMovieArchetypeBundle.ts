import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartRef, IAutoMoviePartUse } from "@automovie/interface";
import type { IMountedPart } from "../internal/templates/IMountedPart";
import { declareBundlePart } from "../internal/templates/declareBundlePart";

/** One repeated unit at keyed places on a binding, a string or a stack. */
export namespace AutoMovieArchetypeBundle {
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly unit: Omit<IMountedPart, "at" | "joint">;
    readonly places: Readonly<Record<string, IAutoMoviePartRef>>;
    readonly publish?: Pick<IAutoMoviePartAssembly, "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig">;
  }

  /** One repeated unit at keyed places on a binding, a string or a stack. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareBundlePart(input);
  }
}
