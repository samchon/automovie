import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";
import type { IMountedPart } from "../internal/templates/IMountedPart";
import { declareKeyFieldPart } from "../internal/templates/declareKeyFieldPart";

/** Independent keys pressed along the local axes of their sockets. */
export namespace AutoMovieArchetypeKeyField {
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly keys: Readonly<Record<string, ICap | IRow>>;
    readonly publish?: Pick<IAutoMoviePartAssembly, "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig">;
  }

  export interface ICap extends Omit<IMountedPart, "joint"> {
    readonly type?: "cap";
    readonly stroke: IAutoMovieModelDeclaration.IExpression<string>;
  }

  export interface IRow {
    readonly type: "pressed";
    readonly part: IAutoMoviePart | IAutoMoviePartUse;
    readonly copies: readonly ICopy[];
  }

  export interface ICopy extends Omit<IAutoMoviePartCopy, "frame"> {
    readonly at: IAutoMoviePartRef;
  }

  /** Independent keys pressed along the local axes of their sockets. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareKeyFieldPart(input);
  }
}
