import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartDeclaredFrame } from "./IAutoMoviePartDeclaredFrame";
import type { IAutoMoviePartUse } from "./IAutoMoviePartUse";

/**
 * One named part occurrence placed directly within a space's local frame.
 */
export interface IAutoMoviePartPlacement {
  /** Literal placement identifier unique among sibling placements in the enclosing space. */
  readonly name: string;

  /** Part occurrence instantiated at `frame`. */
  readonly use: IAutoMoviePartUse;

  /** Rigid placement frame relative to the containing space, by quaternion, facing vectors or Euler turns. */
  readonly frame: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;

  /**
   * Local route, rest distance in metres, and optional published running site
   * name on the part (#8815).
   */
  readonly along?: IAutoMovieModelDeclaration.IBind<
    { readonly way: string; readonly rest: number; readonly site?: string },
    string
  >;

  /** Authored source location carried for diagnostics. */
  readonly location?: IAutoMovieCompilerLocation;
}
