import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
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
  readonly frame: IAutoMoviePartDeclaredFrame;

  /** Local route and rest distance in metres. The frame must agree with the route there. */
  readonly along?: { readonly way: string; readonly rest: number };

  /** Authored source location carried for diagnostics. */
  readonly location?: IAutoMovieCompilerLocation;
}
