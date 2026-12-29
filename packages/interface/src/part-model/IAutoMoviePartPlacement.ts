import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartDeclaredFrame } from "./IAutoMoviePartDeclaredFrame";
import type { IAutoMoviePartUse } from "./IAutoMoviePartUse";

/**
 * One named part occurrence placed within a space, either at a rigid local
 * `frame` or seated `along` a local way (`frame` and `along` are mutually
 * exclusive, #8815).
 */
export type IAutoMoviePartPlacement =
  | IAutoMoviePartPlacement.IFramed
  | IAutoMoviePartPlacement.IAlongWay;

export namespace IAutoMoviePartPlacement {
  /** Fields shared by framed and way-seated placements. */
  export interface ICommon {
    /** Literal placement identifier unique among sibling placements in the enclosing space. */
    readonly name: string;

    /** Part occurrence instantiated at this placement. */
    readonly use: IAutoMoviePartUse;

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Placement positioned by an explicit rigid local frame. */
  export interface IFramed extends ICommon {
    /** Rigid placement frame relative to the containing space, by quaternion, facing vectors or Euler turns. */
    readonly frame: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;

    readonly along?: never;
  }

  /** Placement seated along a local way by rest distance and optional running site (#8815). */
  export interface IAlongWay extends ICommon {
    readonly frame?: never;

    /**
     * Local route, rest distance in metres, and optional published running site
     * name on the part (#8815).
     */
    readonly along: IAutoMovieModelDeclaration.IBind<
      { readonly way: string; readonly rest: number; readonly site?: string },
      string
    >;
  }
}
