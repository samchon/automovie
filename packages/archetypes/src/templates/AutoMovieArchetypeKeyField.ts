import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import type { IMountedPart } from "../internal/templates/IMountedPart";
import { declareKeyFieldPart } from "../internal/templates/declareKeyFieldPart";

/** Independent keys pressed along the local axes of their sockets. */
export namespace AutoMovieArchetypeKeyField {
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly keys: Readonly<Record<string, Omit<IMountedPart, "joint"> & { readonly stroke: number }>>;
    readonly publish?: Pick<IAutoMoviePartAssembly, "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig">;
  }

  /** Independent keys pressed along the local axes of their sockets. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareKeyFieldPart(input);
  }
}
