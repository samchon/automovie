import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";
import { declareKeyFieldPart } from "../../internal/templates/declareKeyFieldPart";
import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";

/** Independent keys pressed along the local axes of their sockets. */
export namespace AutoMovieArchetypeKeyField {
  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly keys: Readonly<Record<string, ICap | IRow>>;
    readonly publish?: IAutoMovieArchetypeMounted.Publish;
  }

  export interface ICap extends Omit<IAutoMovieArchetypeMounted.IFixed, "joint"> {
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
    /** Public name of the copy's contact; the control keeps the copy key. */
    readonly site: string;
  }

  /** Independent keys pressed along the local axes of their sockets. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareKeyFieldPart(input);
  }
}
