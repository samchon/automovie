import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartAxis, IAutoMoviePartUse } from "@automovie/interface";
import type { IMountedPart } from "../internal/templates/IMountedPart";
import { declareLeavesPart } from "../internal/templates/declareLeavesPart";

/** Hinged leaves with separate travel and a rest coordinate at each pivot. */
export namespace AutoMovieArchetypeLeaves {
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly leaves: Readonly<Record<string, Omit<IMountedPart, "joint"> & {
      readonly swing: Exclude<IAutoMoviePartAxis["range"], "endless">;
      readonly home?: IAutoMoviePartAxis["home"];
    }>>;
    readonly publish?: Pick<IAutoMoviePartAssembly, "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig">;
  }

  /** Hinged leaves with separate travel and a rest coordinate at each pivot. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareLeavesPart(input);
  }
}
